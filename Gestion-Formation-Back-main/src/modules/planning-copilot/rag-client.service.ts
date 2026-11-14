import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export type RagEvaluationDoc = {
  id: string;
  texte: string;
  note: number;
  formation_id: string;
  formation_titre: string;
  formation_type: string;
  session_id: string;
  formateur_id?: string | null;
};

export type RagProposal = {
  formateur_id: string;
  creneau_id: string;
  duree_jours: number;
  capacite: number;
  programme_adapte: { jour: number; titre: string; contenu: string }[];
  justifications: {
    formateur: string;
    dates: string;
    capacite: string;
    programme: string;
  };
  alternatives: { formateur_id: string; creneau_id: string; raison: string }[];
  risques: string[];
};

export type RagProposeResponse = {
  proposition: RagProposal;
  sources: {
    texte: string;
    note: number;
    formation_titre: string;
    session_id: string;
  }[];
};

/** Le microservice est injoignable ou a renvoyé une erreur technique. */
export class RagUnavailableError extends Error {}

/** Le LLM n'a pas produit de proposition valide après la nouvelle tentative. */
export class RagRejectedError extends Error {}

const PROPOSE_TIMEOUT_MS = 60_000;
const INDEX_TIMEOUT_MS = 15_000;

@Injectable()
export class RagClientService {
  private readonly logger = new Logger(RagClientService.name);

  constructor(private readonly config: ConfigService) {}

  propose(payload: Record<string, unknown>): Promise<RagProposeResponse> {
    return this.call<RagProposeResponse>('POST', '/propose', payload, PROPOSE_TIMEOUT_MS);
  }

  indexEvaluations(evaluations: RagEvaluationDoc[]): Promise<void> {
    if (!evaluations.length) return Promise.resolve();
    return this.call<void>('POST', '/index/evaluations', { evaluations }, INDEX_TIMEOUT_MS);
  }

  deleteEvaluation(evaluationId: string): Promise<void> {
    return this.call<void>(
      'DELETE',
      `/index/evaluations/${encodeURIComponent(evaluationId)}`,
      undefined,
      INDEX_TIMEOUT_MS,
    );
  }

  private get baseUrl(): string {
    return (this.config.get<string>('RAG_SERVICE_URL') ?? 'http://localhost:8001').replace(/\/$/, '');
  }

  private get apiKey(): string {
    return this.config.get<string>('RAG_API_KEY') ?? '';
  }

  private async call<T>(
    method: 'POST' | 'DELETE',
    path: string,
    body: unknown,
    timeoutMs: number,
  ): Promise<T> {
    let response: Response;

    try {
      response = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': this.apiKey,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (error) {
      this.logger.error(`rag-service injoignable (${path}): ${String(error)}`);
      throw new RagUnavailableError('rag-service injoignable');
    }

    const text = await response.text();

    if (response.status === 422) {
      throw new RagRejectedError(this.extractDetail(text));
    }

    if (!response.ok) {
      this.logger.error(`rag-service ${response.status} (${path}): ${text.slice(0, 300)}`);
      throw new RagUnavailableError(`rag-service a répondu ${response.status}`);
    }

    if (!text) return undefined as T;

    try {
      return JSON.parse(text) as T;
    } catch {
      throw new RagUnavailableError('Réponse illisible renvoyée par rag-service');
    }
  }

  private extractDetail(text: string): string {
    try {
      const parsed = JSON.parse(text) as { detail?: unknown };
      if (typeof parsed.detail === 'string') return parsed.detail;
    } catch {
      // Réponse non JSON : message générique ci-dessous.
    }
    return "Le service d'IA n'a pas produit de proposition valide.";
  }
}
