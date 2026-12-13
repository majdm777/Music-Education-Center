import { ValidateIf, type ValidationOptions } from 'class-validator';

/**
 * Skips validation only when the field is absent, unlike `@IsOptional()` which
 * also accepts an explicit `null`. Use it on values the service trims or
 * converts, where a `null` would reach `null.trim()` or `null.toString()`.
 */
export function IsOptionalField(validationOptions?: ValidationOptions): PropertyDecorator {
  return ValidateIf((_object, value: unknown) => value !== undefined, validationOptions);
}
