import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Bot, Send, Sparkles, Store, Tag, Wallet, Package } from 'lucide-react';

const QUICK_PROMPTS = [
  'Best Biryani near me',
  'Show €2 Deals',
  'Which shops are open?',
  'Track my last order',
  'Any coupon codes?',
  'Check my Wallet',
];

export default function SuperZuPage({
  user,
  shops = [],
  foodItems = [],
  orders = [],
  appFeatures = {},
}) {
  const navigate = useNavigate();
  const botName = appFeatures.superZuName || 'Super Zu AI';
  const greeting =
    appFeatures.superZuGreeting ||
    'Hi! I am Super Zu, your smart assistant on zu online. Ask me about restaurants, Biryani, Mandhi, €2 deals, coupons, or your orders!';

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'bot',
      text: greeting,
      links: [],
    },
  ]);

  if (appFeatures.superZuEnabled === false) {
    return (
      <main className="app-container" style={{ paddingTop: 28, paddingBottom: 90 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex', marginBottom: 16 }}>
          <ArrowLeft size={15} /> Back to Categories
        </Link>
        <div className="panel-card" style={{ textAlign: 'center', padding: 34 }}>
          <Bot size={40} color="#0284c7" style={{ marginBottom: 10 }} />
          <h2 className="section-title">{botName} is currently paused</h2>
          <p className="section-subtitle">
            Admin has temporarily disabled the chatbot feature. Check back soon!
          </p>
        </div>
      </main>
    );
  }

  const buildBotReply = (queryText) => {
    const q = queryText.toLowerCase();
    const openShops = shops.filter((s) => s.isOpen);

    if (q.includes('wallet') || q.includes('balance')) {
      const bal = Number(user?.walletBalance || 0).toFixed(2);
      return {
        text: `Your current zu Wallet balance is €${bal}. You can apply it directly during Checkout!`,
        links: [{ label: 'Open Wallet', to: '/profile?tab=wallet', icon: Wallet }],
      };
    }

    if (q.includes('order') || q.includes('track') || q.includes('status')) {
      const userOrders = orders.filter(
        (o) =>
          o.customerName === user?.name ||
          o.customer === user?.contact ||
          o.customerPhone === user?.phone
      );
      const latest = userOrders[0] || orders[0];
      if (!latest) {
        return {
          text: 'You have not placed an order yet. Explore open restaurants in Food Delivery!',
          links: [{ label: 'Browse Food', to: '/food', icon: Store }],
        };
      }
      return {
        text: `Latest Order ${latest.id} from ${latest.shopName} (€${Number(latest.total).toFixed(2)}) is currently "${latest.status}".`,
        links: [{ label: 'View Order History', to: '/profile?tab=orders', icon: Package }],
      };
    }

    if (q.includes('coupon') || q.includes('offer') || q.includes('discount')) {
      return {
        text: 'Active Promo Codes today: use ZU50 for 50% OFF (up to €5), SAVE2 for Flat €2.00 OFF, or FREEDEL for Free Delivery!',
        links: [{ label: 'Explore Top Offers', to: '/food', icon: Tag }],
      };
    }

    if (q.includes('€2') || q.includes('2 euro') || q.includes('cheap') || q.includes('deal')) {
      const deals = foodItems.filter(
        (f) => f.isAvailable !== false && (f.isTwoEuro || Number(f.price) <= 2)
      );
      return {
        text: `Found ${deals.length} €2 Deals right now! Top picks: ${deals
          .slice(0, 3)
          .map((d) => `${d.name} (${d.restaurant})`)
          .join(', ')}.`,
        links: deals.slice(0, 3).map((d) => ({
          label: `${d.name} — €${Number(d.price).toFixed(2)}`,
          to: `/food/shop/${d.shopId}`,
          icon: Store,
        })),
      };
    }

    if (q.includes('open') || q.includes('shop') || q.includes('restaurant')) {
      return {
        text: `${openShops.length} restaurants are Open Now near you: ${openShops
          .map((s) => `${s.name} (${s.time})`)
          .join(', ')}.`,
        links: openShops.slice(0, 4).map((s) => ({
          label: `${s.name} (${s.time})`,
          to: `/food/shop/${s.id}`,
          icon: Store,
        })),
      };
    }

    // Food keyword search across items & shops (supports natural phrases like "Best Biryani near me")
    const stopWords = new Set(['best', 'near', 'find', 'show', 'give', 'need', 'want', 'some', 'have', 'with', 'from', 'food', 'foods', 'items']);
    const tokens = q
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !stopWords.has(w));

    const matchedItems = foodItems.filter((f) => {
      if (f.isAvailable === false) return false;
      const haystack = `${f.name} ${f.category || ''} ${f.subCategory || ''} ${f.restaurant || ''}`.toLowerCase();
      if (haystack.includes(q)) return true;
      return tokens.some((tok) => haystack.includes(tok));
    });

    if (matchedItems.length > 0) {
      return {
        text: `Here are the best matches for "${queryText}":`,
        links: matchedItems.slice(0, 4).map((it) => ({
          label: `${it.name} • ${it.restaurant} (€${Number(it.price).toFixed(2)})`,
          to: `/food/shop/${it.shopId}`,
          icon: Store,
        })),
      };
    }

    return {
      text: `I can help you find Biryani, Mandhi, Porotta, €2 Deals, open restaurants, coupons (ZU50 / FREEDEL), or track orders! Try one of the quick suggestions below.`,
      links: [{ label: 'Explore Food Delivery', to: '/food', icon: Store }],
    };
  };

  const handleSend = (textToSend) => {
    const clean = (textToSend ?? input).trim();
    if (!clean) return;
    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: clean };
    const reply = buildBotReply(clean);
    const botMsg = {
      id: `b-${Date.now() + 1}`,
      sender: 'bot',
      text: reply.text,
      links: reply.links || [],
    };
    setMessages((prev) => [...prev, userMsg, botMsg]);
    if (textToSend === undefined) setInput('');
  };

  return (
    <main className="app-container" style={{ paddingTop: 18, paddingBottom: 100 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 10 }}>
        <Link to="/" className="nav-btn" style={{ display: 'inline-flex' }}>
          <ArrowLeft size={15} /> Back to Categories
        </Link>
        <span className="status-badge open">
          <Sparkles size={12} style={{ verticalAlign: '-2px', marginRight: 4 }} />
          {botName} Online
        </span>
      </div>

      <section className="superzu-chat-shell">
        <div className="superzu-chat-header">
          <div className="superzu-avatar">
            <Bot size={22} color="#fff" />
          </div>
          <div>
            <h1 style={{ fontSize: 18, fontWeight: 800, color: '#fff' }}>{botName}</h1>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.88)' }}>
              Smart Food, Deals, Wallet & Order Assistant
            </div>
          </div>
        </div>

        <div className="superzu-quick-chips">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              className="superzu-chip-btn"
              onClick={() => handleSend(qp)}
            >
              {qp}
            </button>
          ))}
        </div>

        <div className="superzu-messages">
          {messages.map((m) => (
            <div key={m.id} className={`superzu-msg-row ${m.sender}`}>
              <div className={`superzu-bubble ${m.sender}`}>
                <div>{m.text}</div>
                {m.links && m.links.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
                    {m.links.map((lnk, idx) => {
                      const Icon = lnk.icon || Store;
                      return (
                        <button
                          key={idx}
                          type="button"
                          className="superzu-action-link"
                          onClick={() => navigate(lnk.to)}
                        >
                          <Icon size={13} />
                          <span>{lnk.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <form
          className="superzu-input-bar"
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
        >
          <input
            type="text"
            className="form-input"
            placeholder="Ask Super Zu: e.g. Best Biryani, €2 Deals, Wallet, Coupons..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <button type="submit" className="btn-primary" style={{ padding: '10px 18px' }}>
            <Send size={16} />
          </button>
        </form>
      </section>
    </main>
  );
}
