import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Session } from '../../entities/session.entity';
import { MailService } from '../mail/mail.service';
import { emailHtml } from '../../common/email-helper';
import { buildIcs } from '../../common/ics-helper';

@Injectable()
export class ConvocationService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    private readonly mailService: MailService,
  ) {}

  /** Envoie la convocation (.ics) à tous les participants de la session. */
  async sendConvocations(sessionId: string): Promise<{ sent: number; failed: number }> {
    const session = await this.sessionRepository.findOne({
      where: { id: sessionId },
      relations: { formation: true, participants: true, formateurs: true },
    });
    if (!session) throw new NotFoundException(`Session #${sessionId} introuvable`);
    if (session.isCancelled) throw new BadRequestException('Session annulée.');

    const { start, end } = this.eventDates(session);
    const location = [session.lieu, session.salle].filter(Boolean).join(' - ') || 'Lieu à confirmer';
    const titre = session.formation?.titre || 'Formation';
    const formateur = (session.formateurs || [])
      .map((f) => `${f.prenom} ${f.nom}`)
      .join(', ');

    let sent = 0;
    let failed = 0;

    for (const participant of session.participants || []) {
      const ics = buildIcs({
        uid: `session-${session.id}-${participant.id}@steg-form`,
        title: `Convocation : ${titre}`,
        description: [
          `Vous êtes convoqué(e) à la formation "${titre}".`,
          formateur ? `Formateur : ${formateur}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
        location,
        start,
        end,
        organizerEmail: process.env.MAIL_FROM,
      });

      try {
        await this.mailService.send({
          to: participant.email,
          subject: `Convocation : ${titre}`,
          html: emailHtml(
            `Bonjour ${participant.prenom} ${participant.nom}`,
            `Vous êtes convoqué(e) à la formation "${titre}" le ${start.toLocaleDateString('fr-FR')} à ${session.heureDebut || start.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })} (${location}).`,
            '/mes-formations',
            'Voir mes formations',
          ),
          attachments: [
            {
              filename: `convocation-${titre.replace(/[^a-zA-Z0-9]/g, '_')}.ics`,
              content: ics,
              contentType: 'text/calendar; charset=utf-8; method=REQUEST',
            },
          ],
        });
        sent += 1;
      } catch {
        failed += 1;
      }
    }

    return { sent, failed };
  }

  private eventDates(session: Session): { start: Date; end: Date } {
    const start = this.combine(session.dateDebut, session.heureDebut);
    let end = this.combine(session.dateFin, session.heureFin);
    if (end <= start) end = new Date(start.getTime() + 2 * 60 * 60 * 1000);
    return { start, end };
  }

  private combine(date: Date, time?: string): Date {
    const result = new Date(date);
    if (time && /^\d{2}:\d{2}/.test(time)) {
      const [hours, minutes] = time.split(':').map(Number);
      result.setHours(hours, minutes, 0, 0);
    }
    return result;
  }
}
