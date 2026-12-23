var fetch = require('node-fetch');

module.exports = async function handler(req, res) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  var apiUrl = process.env.DUTTYFY_API_URL;
  if (!apiUrl) {
    return res.status(500).json({ error: 'Servidor nao configurado' });
  }

  var transactionId = req.query.transactionId;
  if (!transactionId) {
    return res.status(400).json({ error: 'transactionId obrigatorio' });
  }

  try {
    var response = await fetch(apiUrl + '?transactionId=' + encodeURIComponent(transactionId), {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    var data = await response.json();

    return res.status(200).json({
      status: data.status,
      paidAt: data.paidAt || null
    });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao verificar status' });
  }
};
