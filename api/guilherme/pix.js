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
  var customer = body.customer || {};

  function gerarCPF() {
    var n = [];
    for (var i = 0; i < 9; i++) n.push(Math.floor(Math.random() * 10));
    var d1 = 0;
    for (var i = 0; i < 9; i++) d1 += n[i] * (10 - i);
    d1 = 11 - (d1 % 11);
    if (d1 >= 10) d1 = 0;
    n.push(d1);
    var d2 = 0;
    for (var i = 0; i < 10; i++) d2 += n[i] * (11 - i);
    d2 = 11 - (d2 % 11);
    if (d2 >= 10) d2 = 0;
    n.push(d2);
    return n.join('');
  }

  var doc = customer.document ? customer.document.replace(/\D/g, '') : gerarCPF();

  var payload = {
    amount: body.amount,
    customer: {
      name: customer.name || 'Doador Anonimo',
      document: doc,
      email: customer.email || 'doador@coracaosolidario.org',
      phone: (customer.phone || '11000000000').replace(/\D/g, '')
    },
    item: body.item || { title: 'Doacao Coracao Solidario', price: body.amount, quantity: 1 },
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
