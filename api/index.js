let appPromise = null;

async function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      const [{ createApp }, { connectDatabase }] = await Promise.all([
        import('../server/src/app.js'),
        import('../server/src/config/db.js'),
      ]);
      await connectDatabase();
      return createApp();
    })().catch((err) => {
      appPromise = null;
      throw err;
    });
  }
  return appPromise;
}

module.exports = async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
};
