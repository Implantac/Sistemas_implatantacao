export const isJwtSecretConfigured = (): boolean => {
  const secret = process.env.JWT_SECRET?.trim();
  return Boolean(secret && secret.length >= 64);
};

export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET?.trim();

  if (!secret || secret.length < 64) {
    throw new Error(
      'JWT_SECRET nao configurado ou muito curto (minimo 64 caracteres). ' +
      'Defina a variavel de ambiente JWT_SECRET antes de iniciar o servidor.'
    );
  }

  return secret;
};
