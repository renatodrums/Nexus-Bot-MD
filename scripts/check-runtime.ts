import { readCredentials } from '../packages/security'

try {
  if (process.argv.includes('--database')) {
    if (!/^postgres(?:ql)?:\/\//.test(process.env.DATABASE_URL || ''))
      throw new Error('Configura DATABASE_URL con la URL PostgreSQL del servicio.')
    const { db } = await import('../packages/database')
    try {
      await db.$queryRaw`SELECT 1`
      console.log('PostgreSQL accesible con DATABASE_URL.')
    } catch (error) {
      const e = error as { code?: string; errorCode?: string }
      const code = e.code || e.errorCode || ''
      console.error('No se pudo conectar a PostgreSQL.' + (/^P\d{4}$/.test(code) ? ' Código Prisma ' + code + '.' : ''))
      process.exitCode = 1
    } finally {
      await db.$disconnect()
    }
  } else {
    readCredentials()
    console.log('Configuración de autenticación válida para este proceso.')
  }
} catch (error) {
  console.error((error as Error).message)
  process.exitCode = 1
}
