import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import Stripe from 'stripe';
import { createClient } from '@supabase/supabase-js';
import { products } from './products.js';

const required = ['STRIPE_SECRET_KEY','STRIPE_WEBHOOK_SECRET','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','ADMIN_TOKEN'];
const missing = required.filter(k => !process.env[k]);
const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.static('public'));
const stripe = process.env.STRIPE_SECRET_KEY ? new Stripe(process.env.STRIPE_SECRET_KEY) : null;
const supabase = process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } }) : null;
const euro = n => (n / 100).toFixed(2);

// Stripe webhook: raw body is required for signature verification.
app.post('/api/stripe-webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET || !supabase) return res.sendStatus(503);
  let event;
  try { event = stripe.webhooks.constructEvent(req.body, req.headers['stripe-signature'], process.env.STRIPE_WEBHOOK_SECRET); }
  catch (err) { return res.status(400).send(`Webhook invalide: ${err.message}`); }
  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;
    const { data: existing } = await supabase.from('orders').select('id').eq('stripe_session_id', session.id).maybeSingle();
    if (!existing) {
      const details = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100 });
      const order = {
        stripe_session_id: session.id,
        payment_status: session.payment_status,
        customer_email: session.customer_details?.email ?? null,
        customer_name: session.customer_details?.name ?? null,
        shipping_address: session.shipping_details?.address ?? null,
        amount_total: session.amount_total,
        currency: session.currency,
        items: details.data.map(x => ({ description: x.description, quantity: x.quantity, amount_total: x.amount_total })),
        status: 'À traiter'
      };
      const { error } = await supabase.from('orders').insert(order);
      if (error) console.error('Enregistrement commande:', error.message);
    }
  }
  res.json({ received: true });
});
app.use(express.json({ limit: '20kb' }));
app.get('/api/products', (_req,res) => res.json(products));
app.post('/api/create-checkout-session', async (req,res) => {
  if (!stripe || !supabase) return res.status(503).json({ error: 'Paiement non configuré. Consultez le guide de mise en service.' });
  try {
    const items = req.body?.items;
    if (!Array.isArray(items) || !items.length || items.length > 30) return res.status(400).json({ error: 'Panier invalide.' });
    const line_items = items.map(item => {
      const product = products.find(p => p.id === item.id);
      const quantity = Number(item.quantity);
      if (!product || !Number.isInteger(quantity) || quantity < 1 || quantity > 10) throw new Error('Article ou quantité invalide.');
      return { quantity, price_data: { currency: 'eur', unit_amount: product.price, product_data: { name: product.name, description: product.description } } };
    });
    const subtotal = line_items.reduce((sum, item) => sum + item.price_data.unit_amount * item.quantity, 0);
    const shipping = subtotal >= 5000 ? 0 : 490;
    const session = await stripe.checkout.sessions.create({
      mode: 'payment', line_items,
      shipping_address_collection: { allowed_countries: ['FR','BE','LU','DE','ES','IT','NL'] },
      phone_number_collection: { enabled: true },
      shipping_options: [{ shipping_rate_data: { type: 'fixed_amount', fixed_amount: { amount: shipping, currency: 'eur' }, display_name: shipping ? 'Livraison standard' : 'Livraison offerte', delivery_estimate: { minimum: { unit: 'business_day', value: 3 }, maximum: { unit: 'business_day', value: 8 } } } }],
      success_url: `${process.env.BASE_URL}/merci.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.BASE_URL}/index.html?paiement=annule`,
      billing_address_collection: 'auto',
      metadata: { store: 'PULSE ATHLETIC' }
    });
    res.json({ url: session.url });
  } catch (e) { res.status(400).json({ error: e.message || 'Impossible de créer le paiement.' }); }
});
function adminOnly(req,res,next) {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i,'');
  if (!process.env.ADMIN_TOKEN || token !== process.env.ADMIN_TOKEN) return res.sendStatus(401);
  if (!supabase) return res.status(503).json({ error: 'Base de données non configurée.' });
  next();
}
app.get('/api/admin/orders', adminOnly, async (_req,res) => {
  const { data, error } = await supabase.from('orders').select('*').order('created_at', { ascending: false }).limit(200);
  if (error) return res.status(500).json({ error: 'Lecture des commandes impossible.' });
  res.json(data);
});
app.patch('/api/admin/orders/:id', adminOnly, async (req,res) => {
  const allowed = ['À traiter','Commandée fournisseur','Expédiée','Livrée','Annulée'];
  if (!allowed.includes(req.body.status)) return res.status(400).json({ error: 'Statut invalide.' });
  const { data, error } = await supabase.from('orders').update({ status: req.body.status }).eq('id', req.params.id).select().single();
  if (error) return res.status(500).json({ error: 'Mise à jour impossible.' });
  res.json(data);
});
app.get('/api/health', (_req,res) => res.json({ status: 'ok', configuration: { stripe: !!stripe, database: !!supabase, missing } }));
const port = process.env.PORT || 4242;
app.listen(port, () => console.log(`PULSE ATHLETIC prêt sur le port ${port}. Configuration manquante: ${missing.join(', ') || 'aucune'}`));
