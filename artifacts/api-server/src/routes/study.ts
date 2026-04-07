import { Router, type IRouter } from "express";
import { GenerateStudyNotesQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

interface Book {
  title: string;
  author: string;
  year: string;
  key: string;
}

interface ResearchData {
  topic: string;
  summary: string;
  key_points: string[];
  books: Book[];
  resources: string[];
}

interface AgentStatus {
  researcher: "idle" | "running" | "done" | "error";
  writer: "idle" | "running" | "done" | "error";
}

interface StudyResult {
  topic: string;
  notes: string;
  research: ResearchData;
  aiEnhanced: boolean;
  agentStatus: AgentStatus;
}

function cleanTopicForSearch(topic: string): string {
  // Strip natural language question prefixes so Wikipedia can find the right article
  return topic
    .trim()
    .replace(/^(what is|what are|what was|what were|tell me about|explain|describe|how does|how do|who is|who was|define|definition of|meaning of)\s+/i, "")
    .trim();
}

async function fetchWikipediaSummary(searchTerm: string): Promise<{
  extract: string;
  pageUrl: string;
} | null> {
  const encoded = encodeURIComponent(searchTerm);

  // 1. Try direct page lookup first
  try {
    const res = await fetch(
      `https://en.wikipedia.org/api/rest_v1/page/summary/${encoded}`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (res.ok) {
      const data = (await res.json()) as {
        extract?: string;
        type?: string;
        content_urls?: { desktop?: { page?: string } };
      };
      // Skip disambiguation pages
      if (data.extract && data.type !== "disambiguation" && data.extract.length > 50) {
        return {
          extract: data.extract,
          pageUrl: data.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encoded}`,
        };
      }
    }
  } catch {
    // try next approach
  }

  // 2. Fall back to Wikipedia search API
  try {
    const searchRes = await fetch(
      `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encoded}&srlimit=1&format=json&origin=*`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (searchRes.ok) {
      const searchData = (await searchRes.json()) as {
        query?: { search?: Array<{ title?: string }> };
      };
      const firstResult = searchData.query?.search?.[0]?.title;
      if (firstResult) {
        const pageRes = await fetch(
          `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(firstResult)}`,
          { signal: AbortSignal.timeout(8000) },
        );
        if (pageRes.ok) {
          const pageData = (await pageRes.json()) as {
            extract?: string;
            content_urls?: { desktop?: { page?: string } };
          };
          if (pageData.extract && pageData.extract.length > 50) {
            return {
              extract: pageData.extract,
              pageUrl: pageData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(firstResult)}`,
            };
          }
        }
      }
    }
  } catch {
    // both approaches failed
  }

  return null;
}

async function researcherAgent(topic: string): Promise<ResearchData> {
  const cleanedTopic = cleanTopicForSearch(topic);
  const searchTerm = cleanedTopic || topic;

  let summary = `No information found for "${topic}". Please try a more specific topic like "machine learning", "black holes", or "World War II".`;
  let key_points: string[] = [];
  let resources: string[] = [];

  const wikiResult = await fetchWikipediaSummary(searchTerm);

  if (wikiResult) {
    summary = wikiResult.extract;
    resources.push(wikiResult.pageUrl);
    key_points = summary
      .split(/\.\s+/)
      .filter((s) => s.trim().length > 20)
      .slice(0, 6)
      .map((s) => s.trim() + (s.endsWith(".") ? "" : "."));
  } else {
    resources.push(
      `https://en.wikipedia.org/wiki/${encodeURIComponent(searchTerm).replace(/%20/g, "_")}`,
    );
  }

  let books: Book[] = [];
  try {
    const encodedSearch = encodeURIComponent(searchTerm);
    const booksRes = await fetch(
      `https://openlibrary.org/search.json?q=${encodedSearch}&limit=5&fields=title,author_name,first_publish_year,key`,
      { signal: AbortSignal.timeout(8000) },
    );
    if (booksRes.ok) {
      const booksData = (await booksRes.json()) as {
        docs?: Array<{
          title?: string;
          author_name?: string[];
          first_publish_year?: number;
          key?: string;
        }>;
      };
      books = (booksData.docs || []).slice(0, 5).map((doc) => ({
        title: doc.title || "Unknown Title",
        author: doc.author_name?.[0] || "Unknown Author",
        year: doc.first_publish_year?.toString() || "Unknown",
        key: doc.key || "",
      }));
    }
  } catch {
    // Open Library failed, return empty books
  }

  return {
    topic,
    summary,
    key_points,
    books,
    resources,
  };
}

function formatManualNotes(research: ResearchData): string {
  const lines: string[] = [];

  lines.push(`# ${research.topic}`);
  lines.push("");
  lines.push("## Introduction");
  lines.push(research.summary);
  lines.push("");

  if (research.key_points.length > 0) {
    lines.push("## Key Concepts");
    for (const point of research.key_points) {
      lines.push(`- ${point}`);
    }
    lines.push("");
  }

  if (research.resources.length > 0) {
    lines.push("## Resources");
    for (const resource of research.resources) {
      lines.push(`- ${resource}`);
    }
    lines.push("");
  }

  if (research.books.length > 0) {
    lines.push("## Recommended Books");
    for (const book of research.books) {
      lines.push(`- "${book.title}" by ${book.author} (${book.year})`);
    }
    lines.push("");
  }

  return lines.join("\n");
}

async function writerAgent(research: ResearchData): Promise<{
  notes: string;
  aiEnhanced: boolean;
}> {
  const groqApiKey = process.env.GROQ_API_KEY;

  if (groqApiKey) {
    try {
      const trimmedSummary = research.summary.slice(0, 800);
      const trimmedPoints = research.key_points.slice(0, 5);

      const prompt = `Convert this structured data into clean educational notes with: Title, Introduction, Key Concepts (bullets), Resources, Books.

Topic: ${research.topic}
Summary: ${trimmedSummary}
Key Points: ${trimmedPoints.join("; ")}
Books: ${research.books
        .slice(0, 3)
        .map((b) => `"${b.title}" by ${b.author}`)
        .join(", ")}
Resources: ${research.resources.join(", ")}

Keep the response concise and well-structured. Use markdown formatting.`;

      const groqRes = await fetch(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${groqApiKey}`,
          },
          body: JSON.stringify({
            model: "llama3-8b-8192",
            messages: [{ role: "user", content: prompt }],
            max_tokens: 800,
            temperature: 0.7,
          }),
          signal: AbortSignal.timeout(15000),
        },
      );

      if (groqRes.ok) {
        const groqData = (await groqRes.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const notes = groqData.choices?.[0]?.message?.content;
        if (notes && notes.trim().length > 0) {
          return { notes, aiEnhanced: true };
        }
      }
    } catch {
      // Groq failed, fall through to manual formatting
    }
  }

  return {
    notes: formatManualNotes(research),
    aiEnhanced: false,
  };
}

router.get("/study/generate", async (req, res): Promise<void> => {
  const parsed = GenerateStudyNotesQueryParams.safeParse(req.query);
  if (!parsed.success) {
    res.status(400).json({
      error: "Bad Request",
      message: "Missing required query parameter: topic",
    });
    return;
  }

  const { topic } = parsed.data;

  req.log.info({ topic }, "[Researcher] fetching");

  const agentStatus: AgentStatus = {
    researcher: "running",
    writer: "idle",
  };

  let research: ResearchData;
  try {
    research = await researcherAgent(topic);
    agentStatus.researcher = "done";
  } catch {
    agentStatus.researcher = "error";
    res.status(500).json({
      error: "Internal Server Error",
      message: "Researcher agent failed to fetch data",
    });
    return;
  }

  req.log.info({ topic }, "[Writer] generating");
  agentStatus.writer = "running";

  let notes: string;
  let aiEnhanced: boolean;

  try {
    const writerResult = await writerAgent(research);
    notes = writerResult.notes;
    aiEnhanced = writerResult.aiEnhanced;
    agentStatus.writer = "done";
  } catch {
    agentStatus.writer = "error";
    notes = formatManualNotes(research);
    aiEnhanced = false;
    agentStatus.writer = "done";
  }

  const result: StudyResult = {
    topic,
    notes,
    research,
    aiEnhanced,
    agentStatus,
  };

  res.json(result);
});

export default router;
