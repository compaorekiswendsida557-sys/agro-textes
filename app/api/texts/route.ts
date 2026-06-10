import { NextRequest, NextResponse } from 'next/server';
import pool, { initTable } from '@/lib/db';

export async function GET() {
  try {
    await initTable();
    const { rows } = await pool.query(
      `SELECT * FROM "GeneratedText" ORDER BY "createdAt" DESC`
    );
    return NextResponse.json({ texts: rows });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { ids } = await req.json();
    if (!Array.isArray(ids) || ids.length === 0)
      return NextResponse.json({ error: 'IDs requis' }, { status: 400 });

    await pool.query(
      `DELETE FROM "GeneratedText" WHERE id = ANY($1::uuid[])`,
      [ids]
    );
    return NextResponse.json({ deleted: ids.length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
