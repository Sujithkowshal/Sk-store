import { GoogleGenAI } from '@google/genai';

interface GeneratedProductData {
  name: string;
  category: 'clothing' | 'watches' | 'jewelry' | 'accessories';
  categoryLabel: string;
  department: string;
  description: string;
  longDescription: string;
  price: number;
  originalPrice: number;
  sku: string;
  badge: string;
  tags: string[];
  specs: Record<string, string>;
  image: string;
}

const CURATED_IMAGES = {
  clothing: [
    'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1509551388413-e18d0ac5d495?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1578632767115-351597cf2477?w=800&auto=format&fit=crop&q=80',
  ],
  watches: [
    'https://images.unsplash.com/photo-1524805444758-089113d48a6d?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&auto=format&fit=crop&q=80',
  ],
  jewelry: [
    'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=800&auto=format&fit=crop&q=80',
  ],
  accessories: [
    'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1622560480605-d83c853bc5c3?w=800&auto=format&fit=crop&q=80',
  ],
};

export async function generateProductWithAI(
  prompt: string,
  category: 'clothing' | 'watches' | 'jewelry' | 'accessories',
  targetPrice: number = 2499
): Promise<GeneratedProductData> {
  const apiKey =
    (typeof process !== 'undefined' && process.env?.GEMINI_API_KEY) ||
    (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_GEMINI_API_KEY);

  const fallbackCategoryImages = CURATED_IMAGES[category] || CURATED_IMAGES.clothing;
  const pickedImage = fallbackCategoryImages[Math.floor(Math.random() * fallbackCategoryImages.length)];

  if (apiKey && apiKey !== 'MY_GEMINI_API_KEY') {
    try {
      const ai = new GoogleGenAI({ apiKey });
      const systemInstruction = `You are a luxury techwear and high-contrast streetwear creative director for SK Store, an architectural streetwear brand based in Bengaluru.
Format output strictly as JSON with keys:
"name": string (punchy uppercase/title case streetwear name),
"categoryLabel": string (e.g. "Outerwear // Waterproof 420 GSM"),
"department": string,
"description": string (short punchy product summary),
"longDescription": string (2 paragraphs detailing fabrication, hardware, and silhouette),
"suggestedPrice": number (in INR),
"originalPrice": number (higher compare-at price in INR),
"sku": string (e.g. SK-ARC-77),
"badge": string (e.g. "ARCHIVE 06", "LIMITED 50"),
"tags": array of 4 strings,
"specs": object with fabric, weight, hardware, silhouette strings`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Create an architectural streetwear product based on: "${prompt}". Category: ${category}. Target price: ₹${targetPrice}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (parsed.name) {
        return {
          name: parsed.name,
          category,
          categoryLabel: parsed.categoryLabel || `${category.toUpperCase()} // ARCHIVE CAPSULE`,
          department: parsed.department || 'Archive Drop',
          description: parsed.description || `Engineered for modern high-tempo urban living. ${prompt}`,
          longDescription: parsed.longDescription || parsed.description,
          price: Number(parsed.suggestedPrice) || targetPrice,
          originalPrice: Number(parsed.originalPrice) || Math.round(targetPrice * 1.35),
          sku: parsed.sku || `SK-${category.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`,
          badge: parsed.badge || 'NEW CAPSULE',
          tags: Array.isArray(parsed.tags) ? parsed.tags : ['Streetwear', 'Limited Drop', 'Archive'],
          specs: parsed.specs || {
            fabric: 'High-Density Architectural Weave',
            weight: '380 GSM Structural Fabric',
            hardware: 'Matte Black Anodized Zinc Alloy',
            silhouette: 'Relaxed Drop-Shoulder Oversized',
          },
          image: pickedImage,
        };
      }
    } catch (err) {
      console.warn('Gemini API call note, using editorial streetwear generator engine:', err);
    }
  }

  // High-contrast editorial procedural generator engine
  const cleanPrompt = prompt.trim() || 'Tactical Capsule Drop';
  const name = cleanPrompt
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');

  const prefixes: Record<string, string> = {
    clothing: 'Outerwear // Technical 420 GSM',
    watches: '316L Surgical Steel // Miyota Movement',
    jewelry: 'Solid 925 Sterling // Hallmarked',
    accessories: 'Ballistic Cordura // Modular Cargo',
  };

  return {
    name: `${name} Edition`,
    category,
    categoryLabel: prefixes[category] || 'Curated // Archive Studio',
    department: 'Archive Capsule',
    description: `Engineered in our Bengaluru studio with Japanese micro-textiles and high-durability craftsmanship. Created for limited 50-piece production.`,
    longDescription: `The ${name} represents our continued exploration of harsh-weather street modularity and raw monolithic aesthetics. Featuring weatherproof finish and precision ergonomic cut.`,
    price: targetPrice,
    originalPrice: Math.round(targetPrice * 1.35),
    sku: `SK-${category.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`,
    badge: 'LIMITED ARCHIVE',
    tags: ['Streetwear', 'Limited Edition', 'Engineered', category],
    specs: {
      fabric: category === 'clothing' ? '3-Layer Tri-Laminate Nylon' : 'Industrial 316L Stainless Steel',
      finish: 'Matte Obsidian PVD Coating',
      hardware: 'YKK Aquaguard® Matte Zips',
      silhouette: 'Engineered Ergonomic Cut',
    },
    image: pickedImage,
  };
}
