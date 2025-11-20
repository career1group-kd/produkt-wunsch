import OpenAI from "openai";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export interface CategorizedProduct {
  proposedName: string;
  category: string;
  subcategory: string;
}

export async function categorizeProductRequest(
  requestText: string,
  availableCategories: { label: string; children?: { label: string }[] }[]
): Promise<CategorizedProduct> {
  const categoriesJson = JSON.stringify(
    availableCategories.map(cat => ({
      category: cat.label,
      subcategories: cat.children?.map(sub => sub.label) || []
    }))
  );

  const prompt = `You are an expert at categorizing educational course requests.

Given the following product/course request:
"${requestText}"

And these available categories:
${categoriesJson}

Analyze the request and return a JSON response with:
1. proposedName: A clear, professional name for this course (max 60 characters)
2. category: The most appropriate main category from the list
3. subcategory: The most appropriate subcategory from within that category

Respond with JSON in this exact format:
{
  "proposedName": "...",
  "category": "...",
  "subcategory": "..."
}`;

  const response = await openai.chat.completions.create({
    model: "gpt-5",
    messages: [
      {
        role: "system",
        content: "You are a course categorization expert. Always respond with valid JSON."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" }
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");

  return {
    proposedName: result.proposedName || requestText,
    category: result.category || "Spezialisierungen",
    subcategory: result.subcategory || "Sonstiges"
  };
}
