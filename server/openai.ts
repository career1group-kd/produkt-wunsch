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

export interface CustomRequestData {
  contactId: string;
  userInput: string;
  proposedName: string;
  category: string;
  subcategory: string;
  createdAt?: string;
}

export interface GroupedRequest {
  groupName: string;
  requests: CustomRequestData[];
  suggestedCategory: string;
  suggestedSubcategory: string;
  isNewCategory: boolean;
  isNewSubcategory: boolean;
}

export async function groupCustomRequests(
  customRequests: any[],
  availableCategories: { label: string; children?: { label: string; items?: string[] }[] }[]
): Promise<GroupedRequest[]> {
  if (customRequests.length === 0) {
    return [];
  }

  // Build list of existing categories and products
  const existingCategories = availableCategories.map(cat => ({
    category: cat.label,
    subcategories: cat.children?.map(sub => ({
      subcategory: sub.label,
      products: sub.items || []
    })) || []
  }));

  const requestsData = customRequests.map(req => ({
    userInput: req.userInput,
    proposedName: req.proposedName,
    currentCategory: req.category,
    currentSubcategory: req.subcategory,
    contactId: req.contactId
  }));

  const prompt = `You are an expert at analyzing and grouping educational course requests.

Given these custom course requests from different customers:
${JSON.stringify(requestsData, null, 2)}

And these existing course categories and products:
${JSON.stringify(existingCategories, null, 2)}

Your task:
1. Identify similar requests that should be grouped together into a single product offering
2. For each group, decide:
   - A clear, professional product name (max 60 characters)
   - Whether it fits into an existing category/subcategory OR if a new one should be created
   - If creating new categories, suggest appropriate names

Return JSON with an array of groups:
{
  "groups": [
    {
      "groupName": "Clear product name",
      "suggestedCategory": "Category name",
      "suggestedSubcategory": "Subcategory name",
      "isNewCategory": false,
      "isNewSubcategory": false,
      "requestIndices": [0, 3, 7]  // indices of requests that belong to this group
    }
  ]
}

Guidelines:
- Group requests that are semantically similar (e.g., "Facebook Marketing", "Instagram Marketing", "Social Media Marketing" could be grouped)
- Prefer existing categories when appropriate
- Only suggest new categories if requests don't fit well into existing structure
- Be conservative with grouping - only group truly similar requests`;

  const response = await openai.chat.completions.create({
    model: "gpt-5",
    messages: [
      {
        role: "system",
        content: "You are an educational product categorization expert. Always respond with valid JSON."
      },
      {
        role: "user",
        content: prompt
      }
    ],
    response_format: { type: "json_object" }
  });

  const result = JSON.parse(response.choices[0].message.content || "{}");
  const groups: GroupedRequest[] = [];

  if (result.groups && Array.isArray(result.groups)) {
    for (const group of result.groups) {
      // Map indices to full request objects with all data
      const groupedRequests: CustomRequestData[] = (group.requestIndices || [])
        .map((idx: number) => {
          const req: any = customRequests[idx];
          if (!req) return null;
          
          return {
            contactId: req.contactId,
            userInput: req.userInput,
            proposedName: req.proposedName,
            category: req.category,
            subcategory: req.subcategory,
            createdAt: req.createdAt
          } as CustomRequestData;
        })
        .filter((req: CustomRequestData | null): req is CustomRequestData => req !== null);

      if (groupedRequests.length > 0) {
        groups.push({
          groupName: group.groupName || "Unbenannte Gruppe",
          requests: groupedRequests,
          suggestedCategory: group.suggestedCategory || "Spezialisierungen",
          suggestedSubcategory: group.suggestedSubcategory || "Sonstiges",
          isNewCategory: group.isNewCategory || false,
          isNewSubcategory: group.isNewSubcategory || false
        });
      }
    }
  }

  return groups;
}
