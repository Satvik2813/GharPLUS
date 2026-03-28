import { GoogleGenAI, Type, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface NutritionInfo {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  micronutrients?: string[];
}

export interface GroceryItem {
  name: string;
  qty: number;
  unit: string;
  price?: number;
  category?: string;
}

export interface MealSlot {
  dish: string;
  ingredients: GroceryItem[];
  nutrition?: NutritionInfo;
}

export interface DayPlan {
  day: string;
  breakfast: MealSlot;
  lunch: MealSlot;
  evening: MealSlot;
  dinner: MealSlot;
  isFastingDay?: boolean;
  isNonVegRestricted?: boolean;
  festivalName?: string;
}

export interface WeeklyPlanResponse {
  days: DayPlan[];
  total_estimated_cost: number;
}

export const geminiService = {
  /**
   * F51: Auto Meal Plan Generation
   */
  async generateWeeklyPlan(params: {
    familySize: number;
    region: string;
    diets: string;
    budget: number;
    fastingDays: string;
    nonVegRestrictions: string;
    festivalName?: string;
    pantryItems: string[];
  }): Promise<WeeklyPlanResponse> {
    const prompt = `
      You are an expert Indian meal planner. Generate a 7-day meal plan.
      Family size: ${params.familySize} people.
      Regional cuisine: ${params.region}.
      Diets: ${params.diets}.
      Weekly budget: ₹${params.budget}.
      Fasting days per person: ${params.fastingDays}.
      Non-veg restriction days: ${params.nonVegRestrictions}.
      Festival this week: ${params.festivalName || "None"}.
      Already have at home (skip these): ${params.pantryItems.join(", ")}.

      Return ONLY valid JSON in this exact format:
      {
        "days": [
          {
            "day": "Monday",
            "breakfast": { 
              "dish": "Idli Sambar", 
              "ingredients": [{"name":"Idli rice","qty":300,"unit":"g"},...],
              "nutrition": { "calories": 350, "protein": 8, "carbs": 65, "fat": 4, "micronutrients": ["Vitamin B12", "Iron"] }
            },
            "lunch": { "dish": "Rice Dal Curry", "ingredients": [...], "nutrition": {...} },
            "evening": { "dish": "Chai Biscuits", "ingredients": [...], "nutrition": {...} },
            "dinner": { "dish": "Chapati Dal", "ingredients": [...], "nutrition": {...} }
          }
        ],
        "total_estimated_cost": 285
      }
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview", // Using a stable model name
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "{}");
  },

  /**
   * F16: Dish to Ingredients & Nutrition Extraction
   */
  async extractIngredients(dishName: string, familySize: number, region: string): Promise<{ ingredients: GroceryItem[], nutrition: NutritionInfo }> {
    const prompt = `
      List exact ingredients with quantities and estimated nutritional info for '${dishName}'
      for ${familySize} people. ${region} style cooking.
      Return ONLY valid JSON:
      {
        "ingredients": [{"name": "Tomato", "qty": 3, "unit": "pieces"}, ...],
        "nutrition": { "calories": 400, "protein": 15, "carbs": 50, "fat": 10, "micronutrients": ["Vitamin C", "Potassium"] }
      }
      No extra text. JSON only.
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "{\"ingredients\":[], \"nutrition\":{}}");
  },

  /**
   * F4: Voice Input Parsing
   */
  async parseVoiceInput(transcribedText: string): Promise<string[]> {
    const prompt = `
      Extract all grocery item names from this text.
      Text: '${transcribedText}'
      Return ONLY a valid JSON array of strings representing the item names.
      Examples:
      Input: 'paaalu add cheyyi' -> Output: ["Milk"]
      Input: '2kg onions and tomatoes chahiye' -> Output: ["Onion", "Tomato"]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "[]");
  },

  /**
   * F5: Fridge Scan Image Analysis
   */
  async analyzeFridgeImage(base64Image: string, mimeType: string = "image/jpeg"): Promise<string[]> {
    const prompt = `
      Identify the edible grocery/pantry items visible in this image.
      Return ONLY a valid JSON array of strings representing the item names.
      Example: ["Milk", "Eggs", "Tomatoes", "Coriander"]
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: {
        parts: [
          { text: prompt },
          { inlineData: { data: base64Image, mimeType } }
        ]
      },
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "[]");
  },

  /**
   * F20: Smart Swap Suggestion
   */
  async getSmartSwap(itemName: string, currentPrice: number, healthConditions: string[]): Promise<{
    alternative: string;
    price_estimate: number;
    reason: string;
  }> {
    const prompt = `
      Suggest a cheaper alternative for '${itemName}' (₹${currentPrice}) in India.
      Requirements: same nutritional value, available in Indian grocery stores.
      Member health conditions: ${healthConditions.join(", ")}.
      Return ONLY valid JSON:
      {"alternative": "Peanuts", "price_estimate": 20, "reason": "Same protein content"}
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      },
    });

    return JSON.parse(response.text || "{}");
  }
};

export const minaniService = {
  createChat() {
    return ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: "You are MINANI, a helpful, friendly AI assistant for the GharPlus app. You help users with meal planning, budgeting, and family management. Keep responses concise and conversational. Do not use markdown formatting like **bold** if it makes it hard to read aloud, keep it natural.",
      }
    });
  },
  async generateSpeech(text: string) {
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash-preview-tts",
        contents: [{ parts: [{ text }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Kore' },
            },
          },
        },
      });
      return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    } catch (e) {
      console.error("TTS Error", e);
      return null;
    }
  }
};
