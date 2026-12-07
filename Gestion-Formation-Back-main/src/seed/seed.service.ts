import { Injectable, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../entities/user.entity';
import { Entreprise } from '../entities/entreprise.entity';
import { Formation } from '../entities/formation.entity';
import { UserRole, FormationType } from '../common/enums';

function requireSeedPassword(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`${name} doit être défini pour exécuter le seed de démonstration.`);
  }
  return value;
}

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Entreprise)
    private readonly entrepriseRepository: Repository<Entreprise>,
    @InjectRepository(Formation)
    private readonly formationRepository: Repository<Formation>,
  ) {}

  async onApplicationBootstrap() {
    if (process.env.NODE_ENV === 'production') {
      return;
    }
    await this.seedEntreprises();
    await this.seedUsers();
    await this.seedFormations();
  }

  private async seedEntreprises() {
    const directions = [
      {
        nom: 'STEG - District de Tunis',
        email: 'district.tunis@steg.tn',
        codeDirection: 'D-TUN',
        typeDirection: 'District',
        localisation: 'Tunis',
      },
    ];
//hjjhjy
    for (const d of directions) {
      const dir = await this.entrepriseRepository.findOneBy({ email: d.email });
      if (!dir) {
        await this.entrepriseRepository.save(this.entrepriseRepository.create(d));
        console.log(`✓ Direction seedée : ${d.nom}`);
      }
    }
  }

  private async seedUsers() {
    const adminPassword = requireSeedPassword('SEED_ADMIN_PASSWORD');
    const formateurPassword = requireSeedPassword('SEED_FORMATEUR_PASSWORD');
    const users = [
      {
        username: 'admin',
        email: 'lotfi.makhlouf@sesame.com.tn',
        password: adminPassword,
        role: UserRole.ADMIN,
        nom: 'Admin',
        prenom: 'Super',
        directionText: 'Direction de la Formation',
      },
      {
        username: 'formateur',
        email: 'lotfimakhlouf2000@gmail.com',
        password: formateurPassword,
        role: UserRole.FORMATEUR,
        nom: 'Ben Salah',
        prenom: 'Ahmed',
        qualifications: 'Formateur certifié habilitations électriques',
        specialites: 'Électricité industrielle, Sécurité HTA',
        noteGlobale: 4.7,
      },
    ];

    for (const userData of users) {
      let user = await this.userRepository.findOneBy({ email: userData.email });
      if (!user) {
        user = await this.userRepository.findOneBy({ username: userData.username });
      }
      if (!user) {
        const hashedPassword = await bcrypt.hash(userData.password, 10);
        try {
          user = await this.userRepository.save(
            this.userRepository.create({ ...userData, password: hashedPassword }),
          );
          console.log(`✓ ${userData.role} seedé : ${userData.email}`);
        } catch (err: any) {
          if (err.code === 'ER_DUP_ENTRY') {
            console.log(`✓ ${userData.role} déjà existant : ${userData.email}`);
          } else {
            throw err;
          }
        }
      } else if (!user.isActive) {
        await this.userRepository.update(user.id, { isActive: true });
        console.log(`✓ ${userData.role} activé : ${userData.email}`);
      }
    }

    const formateurNotes: Record<string, number> = {
      'lotfimakhlouf2000@gmail.com': 4.7,
    };

    for (const [email, note] of Object.entries(formateurNotes)) {
      const formateur = await this.userRepository.findOneBy({ email });
      if (formateur && !Number(formateur.noteGlobale)) {
        await this.userRepository.update(formateur.id, { noteGlobale: note });
      }
    }
  }

  private async seedFormations() {
    const formations = [
      {
        titre: 'BC/CBR - Consignation et Rétablissement',
        description: 'Formation combinée consignation et rétablissement pour techniciens polyvalents.',
        objectifs: 'Maîtriser les procédures de consignation et de rétablissement, assurer la sécurité des interventions.',
        prerequis: 'Habilitation B0/H0V',
        categorie: 'Habilitations Électriques',
        tarif: 2800,
        type: FormationType.CATALOGUE,
        programme:
          'Jour 1 : cadre réglementaire et risques électriques\nJour 2 : préparation et pose des consignations\nJour 3 : vérifications et essais\nJour 4 : rétablissement et remise en service\nJour 5 : mises en situation et évaluation',
        dureeEnHeures: 35,
        dureeEnJours: 5,
        capaciteMax: 8,
      },
    ];

    for (const f of formations) {
      const existing = await this.formationRepository.findOneBy({ titre: f.titre });
      if (!existing) {
        await this.formationRepository.save(this.formationRepository.create(f));
        console.log(`✓ Formation seedée : ${f.titre}`);
      } else if (!existing.programme) {
        await this.formationRepository.update(existing.id, { programme: f.programme });
        console.log(`✓ Programme complété : ${f.titre}`);
      }
    }
  }
}
