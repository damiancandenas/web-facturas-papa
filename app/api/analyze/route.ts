import { NextRequest, NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const PROMPT = `Analizá esta factura y extraé los datos en formato JSON.

Respondé ÚNICAMENTE con JSON válido (sin markdown, sin texto extra):
{
  "tipo": "compra",
  "proveedor": "Nombre de la empresa emisora de la factura",
  "ruc_emisor": "RUT del emisor solo dígitos sin puntos ni guiones",
  "ruc_comprador": "RUT del comprador solo dígitos, o null si no aparece",
  "fecha": "YYYY-MM-DD",
  "subtotal": 1000.00,
  "porcentaje_iva": 22,
  "monto_iva": 220.00,
  "total": 1220.00,
  "moneda": "UYU",
  "confidence": 0.95
}

Reglas:
- "tipo" es "compra" si la factura fue emitida por un proveedor hacia el usuario; "venta" si fue emitida por el usuario a un cliente
- "porcentaje_iva" solo puede ser 0, 10 o 22
- Si no podés determinar un campo, usá null
- "moneda" puede ser "UYU", "USD" o "EUR"
- "confidence" entre 0 y 1 según tu certeza en los datos extraídos`;

type MediaType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp' | 'application/pdf';

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No se recibió archivo' }, { status: 400 });
    }

    const buffer = await file.arrayBuffer();
    const base64 = Buffer.from(buffer).toString('base64');
    const mediaType = (file.type || 'image/jpeg') as MediaType;
    const isPdf = mediaType === 'application/pdf';

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const content: any[] = isPdf
      ? [
          {
            type: 'document',
            source: { type: 'base64', media_type: 'application/pdf', data: base64 },
          },
          { type: 'text', text: PROMPT },
        ]
      : [
          {
            type: 'image',
            source: {
              type: 'base64',
              media_type: mediaType as 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp',
              data: base64,
            },
          },
          { type: 'text', text: PROMPT },
        ];

    const message = await anthropic.messages.create({
      model: 'claude-opus-4-8',
      max_tokens: 1024,
      messages: [{ role: 'user', content }],
    });

    const text = message.content[0].type === 'text' ? message.content[0].text : '';

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error('No se encontró JSON en la respuesta');

    const data = JSON.parse(jsonMatch[0]);
    return NextResponse.json(data);
  } catch (err) {
    console.error('Analyze error:', err);
    return NextResponse.json({ error: 'Error al analizar la factura' }, { status: 500 });
  }
}
