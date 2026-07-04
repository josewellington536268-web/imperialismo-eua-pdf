const { getConfig } = require('./lib/config');

exports.handler = async () => {
  const config = await getConfig();
  return {
    statusCode: 200,
    body: JSON.stringify({
      nome_produto: config.nome_produto,
      preco: config.preco,
    }),
  };
};
