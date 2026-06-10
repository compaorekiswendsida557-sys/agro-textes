import { NextRequest, NextResponse } from 'next/server';
import pool from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const { content } = await req.json();
    if (!content?.trim()) return NextResponse.json({ error: 'Contenu requis' }, { status: 400 });

    const { rows } = await pool.query(
      `UPDATE "GeneratedText" SET content = $1, "updatedAt" = NOW() WHERE id = $2 RETURNING *`,
      [content.trim(), id]
    );
    if (rows.length === 0) return NextResponse.json({ error: 'Non trouvé' }, { status: 404 });
    return NextResponse.json({ text: rows[0] });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await pool.query(`DELETE FROM "GeneratedText" WHERE id = $1`, [id]);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
