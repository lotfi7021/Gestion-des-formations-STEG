import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { EvaluationIndexerService } from '../modules/planning-copilot/indexing/evaluation-indexer.service';

async function main() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  try {
    const indexer = app.get(EvaluationIndexerService);
    const result = await indexer.backfill(100);

    console.log(
      `Backfill RAG terminé : ${result.indexed} évaluation(s) indexée(s) en ${result.batches} lot(s), ${result.failures} échec(s).`,
    );

    if (result.failures > 0) {
      console.warn('Certains lots ont échoué : vérifiez que rag-service est démarré.');
      process.exitCode = 1;
    }
  } finally {
    await app.close();
  }
}

main().catch((error) => {
  console.error('Backfill RAG échoué', error);
  process.exit(1);
});
