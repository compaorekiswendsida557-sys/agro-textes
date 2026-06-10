import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import pool, { initTable } from '@/lib/db';
import { applyBold } from '@/lib/bold';

const AGRO_PAGE_ID = 'e857ce67-f5a3-4dec-a9f3-b2fa23673c87';

export async function POST(req: NextRequest) {
  try {
    const { theme, count = 50 } = await req.json();
    if (!theme?.trim()) return NextResponse.json({ error: 'Thème requis' }, { status: 400 });

    await initTable();

    // Fetch 15 example posts from Agro-pastorale Tech
    const { rows: examples } = await pool.query<{ content: string }>(
      `SELECT content FROM "Post" WHERE "pageId" = $1 AND status = 'PUBLISHED'
       ORDER BY RANDOM() LIMIT 15`,
      [AGRO_PAGE_ID]
    );

    const examplesText = examples.map((e, i) => `--- Exemple ${i + 1} ---\n${e.content}`).join('\n\n');

    const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

    const message = await client.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 16000,
      messages: [
        {
          role: 'user',
          content: `Tu es un expert en marketing digital pour l'agropastoral au Burkina Faso, travaillant pour la page "Agro-pastorale Tech".

Voici des exemples de publications réelles de cette page :

${examplesText}

CONSIGNE : Génère exactement ${count} textes de publications Facebook originaux pour le thème suivant : "${theme}"

RÈGLES ABSOLUES :
1. Mets les TITRES et MOTS IMPORTANTS entre **double astérisques** (ex: **APPEL URGENT**, **Agro-pastorale Tech**)
2. Utilise des emojis variés comme dans les exemples
3. Inclus toujours à la fin : 📞 +226 52 49 39 23 / 06 56 06 31
4. Varie les accroches, les structures et les angles d'approche
5. Adapte le ton à l'audience burkinabè (éleveurs, agriculteurs, entrepreneurs)
6. Chaque texte doit être complet et prêt à publier

FORMAT DE RÉPONSE : Retourne UNIQUEMENT un tableau JSON valide, sans aucun texte avant ou après :
[{"text": "contenu du texte 1"}, {"text": "contenu du texte 2"}, ...]`,
        },
      ],
    });

    const raw = (message.content[0] as { text: string }).text.trim();

    // Extract JSON from response
    const jsonMatch = raw.match(/\[[\s\S]*\]/);
    if (!jsonMatch) throw new Error('Format de réponse invalide');

    const parsed: { text: string }[] = JSON.parse(jsonMatch[0]);

    // Apply bold conversion and save to DB
    const saved = [];
    for (const item of parsed) {
      const content = applyBold(item.text);
      const { rows } = await pool.query<{ id: string; content: string; theme: string; createdAt: Date }>(
        `INSERT INTO "GeneratedText" (content, theme) VALUES ($1, $2) RETURNING *`,
        [content, theme.trim()]
      );
      saved.push(rows[0]);
    }

    return NextResponse.json({ texts: saved, count: saved.length });
  } catch (err) {
    console.error('Generate error:', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
