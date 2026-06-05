import Anthropic from '@anthropic-ai/sdk';
import { buildEUDRSystemPrompt, OperatorInfo } from '@/lib/eudr-prompt';

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return Response.json(
      { error: 'ANTHROPIC_API_KEY no configurado. Revisa tu archivo .env.local' },
      { status: 500 }
    );
  }

  let csvData: string;
  let operatorInfo: OperatorInfo | undefined;

  try {
    const body = await request.json();
    csvData = body.csvData;
    operatorInfo = body.operatorInfo;
  } catch {
    return Response.json({ error: 'Cuerpo de solicitud inválido' }, { status: 400 });
  }

  if (!csvData?.trim()) {
    return Response.json({ error: 'Se requieren datos CSV del proveedor' }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const messageStream = anthropic.messages.stream({
          model: 'claude-opus-4-8',
          max_tokens: 4096,
          thinking: { type: 'adaptive' },
          system: buildEUDRSystemPrompt(operatorInfo),
          messages: [
            {
              role: 'user',
              content: `Genera la Declaración de Diligencia Debida EUDR con los siguientes datos del proveedor:\n\n${csvData}`,
            },
          ],
        });

        for await (const event of messageStream) {
          if (
            event.type === 'content_block_delta' &&
            event.delta.type === 'text_delta'
          ) {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
      } catch (error) {
        const msg =
          error instanceof Error ? error.message : 'Error desconocido al llamar a Claude';
        controller.enqueue(encoder.encode(`\n\n[ERROR]: ${msg}`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
