export async function register(): Promise<void> {
  if (
    process.env.NEXT_RUNTIME === 'nodejs' &&
    process.env.NEXT_PHASE !== 'phase-production-build'
  ) {
    const { loadDashboardConfigOrExit } = await import('@hookrelay/contracts');
    loadDashboardConfigOrExit();
  }
}
