import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Evaluation } from '../../../entities/evaluation.entity';
import type { RagEvaluationDoc } from '../rag-client.service';
import { RagClientService } from '../rag-client.service';

const DEFAULT_BATCH_SIZE = 100;

/**
 * Synchronise les commentaires d'évaluation vers rag-service.
 * Toutes les méthodes publiques capturent leurs erreurs : un rag-service
 * arrêté ne doit jamais faire échouer l'opération métier appelante.
 */
@Injectable()
export class EvaluationIndexerService {
  private readonly logger = new Logger(EvaluationIndexerService.name);

  constructor(
    @InjectRepository(Evaluation)
    private readonly evaluations: Repository<Evaluation>,
    private readonly rag: RagClientService,
  ) {}

  async indexEvaluation(id: string): Promise<void> {
    try {
      const evaluation = await this.evaluations.findOne({
        where: { id },
        relations: { formateur: true, session: { formation: true } },
      });
      if (!evaluation) return;

      if (!evaluation.commentaire?.trim()) {
        await this.rag.deleteEvaluation(id);
        return;
      }

      await this.rag.indexEvaluations([this.toDoc(evaluation)]);
    } catch (error) {
      this.logger.warn(`Indexation RAG ignorée pour l'évaluation ${id} : ${String(error)}`);
    }
  }

  async deleteEvaluation(id: string): Promise<void> {
    try {
      await this.rag.deleteEvaluation(id);
    } catch (error) {
      this.logger.warn(`Désindexation RAG ignorée pour l'évaluation ${id} : ${String(error)}`);
    }
  }

  async backfill(
    batchSize = DEFAULT_BATCH_SIZE,
  ): Promise<{ indexed: number; batches: number; failures: number }> {
    let skip = 0;
    let indexed = 0;
    let batches = 0;
    let failures = 0;

    for (;;) {
      const rows = await this.evaluations.find({
        where: { commentaire: Not(IsNull()) },
        relations: { formateur: true, session: { formation: true } },
        order: { createdAt: 'ASC', id: 'ASC' },
        skip,
        take: batchSize,
      });

      if (!rows.length) break;

      batches += 1;
      skip += rows.length;

      const docs = rows
        .map((evaluation) => this.toDoc(evaluation))
        .filter((doc) => doc.texte.trim().length > 0);

      if (!docs.length) continue;

      try {
        await this.rag.indexEvaluations(docs);
        indexed += docs.length;
      } catch (error) {
        failures += 1;
        this.logger.warn(`Lot RAG ${batches} non indexé : ${String(error)}`);
      }
    }

    return { indexed, batches, failures };
  }

  private toDoc(evaluation: Evaluation): RagEvaluationDoc {
    const session = evaluation.session;
    const formation = session?.formation;

    return {
      id: evaluation.id,
      texte: evaluation.commentaire ?? '',
      note: Number(evaluation.note) || 0,
      formation_id: formation?.id ?? '',
      formation_titre: formation?.titre ?? '',
      formation_type: formation?.type ?? '',
      session_id: session?.id ?? '',
      formateur_id: evaluation.formateur?.id ?? null,
    };
  }
}
