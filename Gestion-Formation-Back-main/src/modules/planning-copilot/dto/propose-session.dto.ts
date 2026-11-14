import {
  IsDateString,
  IsInt,
  IsOptional,
  IsUUID,
  Max,
  Min,
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
} from 'class-validator';

function IsAfterProperty(property: string, options?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      name: 'isAfterProperty',
      target: object.constructor,
      propertyName,
      constraints: [property],
      options,
      validator: {
        validate(value: unknown, args: ValidationArguments) {
          const [related] = args.constraints as [string];
          const other = (args.object as Record<string, unknown>)[related];
          if (!value || !other) return true;
          return new Date(value as string) > new Date(other as string);
        },
        defaultMessage(args: ValidationArguments) {
          const [related] = args.constraints as [string];
          return `${args.property} doit être postérieur à ${related}`;
        },
      },
    });
  };
}

export class ProposeSessionDto {
  @IsUUID('all', { message: 'formationId doit être un identifiant valide' })
  formationId: string;

  @IsDateString({}, { message: 'periodeDebut doit être une date ISO valide' })
  periodeDebut: string;

  @IsDateString({}, { message: 'periodeFin doit être une date ISO valide' })
  @IsAfterProperty('periodeDebut', {
    message: 'periodeFin doit être postérieure à periodeDebut',
  })
  periodeFin: string;

  @IsOptional()
  @IsInt({ message: 'nbJoursSouhaite doit être un entier' })
  @Min(1, { message: 'nbJoursSouhaite doit être au moins 1' })
  @Max(30, { message: 'nbJoursSouhaite ne peut pas dépasser 30' })
  nbJoursSouhaite?: number;

  @IsOptional()
  @IsUUID('all', { message: 'entrepriseId doit être un identifiant valide' })
  entrepriseId?: string;
}
