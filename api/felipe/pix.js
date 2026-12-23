var fetch = require('node-fetch');

async function fetchComRetry(url, options, tentativas) {
  if (!tentativas) tentativas = 3;
  for (var i = 0; i < tentativas; i++) {
    var res = await fetch(url, options);
    if (res.status < 500 || i === tentativas - 1) return res;
    await new Promise(function(r) { setTimeout(r, Math.pow(2, i) * 1000); });
  }
}

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  var apiUrl = process.env.DUTTYFY_API_URL;
  if (!apiUrl) {
    return res.status(500).json({ error: 'Servidor nao configurado' });
  }

  var body = req.body;
  if (!body || !body.amount || body.amount < 100) {
    return res.status(400).json({ error: 'Valor minimo: R$ 1,00' });
  }
  if (!body.customer || !body.customer.document) {
    return res.status(400).json({ error: 'CPF obrigatorio' });
  }

  var payload = {
    amount: body.amount,
    customer: {
      name: body.customer.name || 'Doador Anonimo',
      document: body.customer.document.replace(/\D/g, ''),
      email: body.customer.email || 'doador@coracaosolidario.org',
      phone: (body.customer.phone || '11000000000').replace(/\D/g, '')
    },
    items: [body.item || { title: 'Doacao Coracao Solidario', price: body.amount, quantity: 1 }],
    paymentMethod: 'PIX'
  };

  try {
    var response = await fetchComRetry(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    var data = await response.json();

    if (!response.ok) {
      return res.status(response.status).json({ error: data.message || 'Erro na API de pagamento' });
    }

    return res.status(200).json({
      pixCode: data.pixCode,
      transactionId: data.transactionId,
      status: data.status
    });
  } catch (err) {
    return res.status(500).json({ error: 'Erro interno do servidor' });
  }
};
