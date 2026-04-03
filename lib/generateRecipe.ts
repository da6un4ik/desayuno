export interface Recipe {
  title: string;
  calories: number;
  protein: number;
  fat: number;
  carbs: number;
  time: string;
  steps: string[];
}

const modeMap: Record<string, string> = {
  'weight-loss': 'Похудение',
  protein: 'Белок',
  kids: 'Детский',
  hearty: 'Сытный',
  requirements: 'Требования'
};

function isRecipe(data: unknown): data is Recipe {
  if (!data || typeof data !== 'object') {
    return false;
  }

  const candidate = data as Partial<Recipe>;

  return (
    typeof candidate.title === 'string' &&
    typeof candidate.calories === 'number' &&
    typeof candidate.protein === 'number' &&
    typeof candidate.fat === 'number' &&
    typeof candidate.carbs === 'number' &&
    typeof candidate.time === 'string' &&
    Array.isArray(candidate.steps) &&
    candidate.steps.every((step) => typeof step === 'string') &&
    candidate.steps.length >= 3 &&
    candidate.steps.length <= 6
  );
}

function normalizeJson(content: string): string {
  const trimmed = content.trim();

  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }

  return trimmed;
}

interface HuggingFaceResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
}

export async function generateRecipe(mode: string): Promise<Recipe> {
  const apiKey = process.env.HUGGINGFACE_API_KEY;

  if (!apiKey) {
    throw new Error('HUGGINGFACE_API_KEY is not configured');
  }

  const selectedMode = modeMap[mode] ?? mode;
  const prompt = `Создай завтрак в режиме "${selectedMode}". Верни только JSON без markdown и комментариев. Формат: {"title":string,"calories":number,"protein":number,"fat":number,"carbs":number,"time":string,"steps":string[]} где steps содержит от 3 до 6 шагов.`;

  try {
    const response = await fetch('https://router.huggingface.co/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'mistralai/Mistral-7B-Instruct-v0.2',
        messages: [
          {
            role: 'system',
            content: 'Return only valid JSON. No markdown.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.6
      }),
      cache: 'no-store'
    });

    if (!response.ok) {
      throw new Error(`AI API request failed: ${response.status}`);
    }

    const payload = (await response.json()) as HuggingFaceResponse;
    const content = payload.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('AI API returned empty content');
    }

    const parsed = JSON.parse(normalizeJson(content)) as unknown;

    if (!isRecipe(parsed)) {
      throw new Error('AI API returned invalid recipe schema');
    }

    return parsed;
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(`Failed to generate recipe: ${error.message}`);
    }

    throw new Error('Failed to generate recipe: unknown error');
  }
}
