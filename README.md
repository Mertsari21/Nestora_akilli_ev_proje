# Nestora — Akıllı Ev Enerji ve Cihaz Yönetimi

> **Teknolojiyi görünmez kıl, yaşamı kolaylaştır.**

Nestora; evdeki akıllı cihazları tek merkezden kontrol etmenizi, anlık güç tüketimini (W / kW / kWh) ve Türkiye mesken kademeli elektrik tarifesine göre tahmini aylık faturanızı canlı izlemenizi sağlayan, tamamen istemci tarafında çalışan simülasyon tabanlı bir akıllı ev otomasyon platformudur.

## Özellikler

- **Akıllı Cihaz Kontrolü**: Salon, Mutfak, Yatak Odası, Çalışma Odası ve Antre cihazlarını tek dokunuşla açıp kapatma, bekleme (standby) dahil tam güç kesme (`0 W`) ve yeni cihaz ekleme.
- **Canlı Enerji & Kademeli Fatura**: Recharts ile günlük, haftalık ve aylık grafikler; cihaz/oda bazlı tüketim dağılımı; 1. ve 2. kademe enerji bedeli, dağıtım bedeli, BTV ve KDV kalemleri.
- **Önce / Sonra Etki Sistemi**: Her cihaz, sıcaklık, senaryo ve otomasyon işleminde anlık güç, günlük kWh ve aylık fatura farkını gösteren Etki Özeti ve zaman damgalı Etki Geçmişi.
- **Akıllı Tasarruf Modu**: Boşta cihazları otomatik kapatıp klimayı 24°C optimum değere ayarlayarak tahmini aylık tasarruf (₺, kWh, kg CO₂) hesaplama.
- **Koyu / Açık Tema & Erişilebilirlik**: `localStorage` destekli tema kalıcılığı, klavye navigasyonu ve `prefers-reduced-motion` uyumu.

## Geliştirme ve Test Komutları

```bash
npm install
npm run dev         # Geliştirme sunucusu (http://localhost:3000)
npm run typecheck   # TypeScript tip kontrolü (tsc --noEmit)
npm test            # Vitest & React Testing Library testleri
npm run build       # Üretim derlemesi (vite build)
```

> **Not**: Tüm cihazlar ve fatura hesaplamaları simülasyon verileriyle çalışır; harici API anahtarı gerektirmez.
