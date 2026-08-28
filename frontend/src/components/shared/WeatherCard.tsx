import React from 'react';
import { 
  CloudSun, 
  CloudRain, 
  Thermometer, 
  Droplets, 
  Wind, 
  Clock,
  CheckCircle,
  AlertTriangle
} from 'lucide-react';

interface WeatherCardProps {
  weather: {
    temp_c: number;
    condition_en: string;
    condition_bn: string;
    humidity: number;
    wind_kph: number;
    rain_probability: number;
    is_suitable_for_harvesting: boolean;
    updated_at: string;
    is_fallback?: boolean;
  } | null;
  isLoading?: boolean;
  titleEn?: string;
  titleBn?: string;
}

export function WeatherCard({ 
  weather, 
  isLoading = false,
  titleEn = "Union Weather Advisory",
  titleBn = "ইউনিয়ন আবহাওয়া পরামর্শ"
}: WeatherCardProps) {
  if (isLoading) {
    return (
      <div className="card animate-pulse" style={{ 
        padding: '1.5rem', 
        minHeight: '160px', 
        backgroundColor: 'var(--surface-dark)',
        border: '1px solid var(--surface-border)',
        borderRadius: 'var(--radius-lg)'
      }}>
        <div style={{ width: '40%', height: '16px', backgroundColor: 'var(--surface-border)', borderRadius: '4px', marginBottom: '1rem' }} />
        <div style={{ width: '70%', height: '32px', backgroundColor: 'var(--surface-border)', borderRadius: '4px', marginBottom: '0.75rem' }} />
        <div style={{ width: '50%', height: '14px', backgroundColor: 'var(--surface-border)', borderRadius: '4px' }} />
      </div>
    );
  }

  if (!weather) return null;

  // Format updated time
  let updatedStr = 'N/A';
  try {
    if (weather.updated_at) {
      const d = new Date(weather.updated_at);
      updatedStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
    }
  } catch (err) {
    // Fail silently
  }

  const isRainy = weather.condition_en.toLowerCase().includes('rain') || weather.condition_en.toLowerCase().includes('drizzle') || weather.condition_en.toLowerCase().includes('thunderstorm');

  return (
    <div className="card" style={{
      padding: '1.25rem 1.5rem',
      borderRadius: 'var(--radius-lg)',
      background: 'linear-gradient(135deg, #0f766e 0%, #115e59 100%)',
      color: '#ffffff',
      display: 'flex',
      flexDirection: 'column',
      gap: '1rem',
      border: '1px solid rgba(255,255,255,0.1)',
      boxShadow: 'var(--shadow-md)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Decorative Background Icon */}
      <div style={{
        position: 'absolute',
        right: '-10px',
        bottom: '-10px',
        opacity: 0.08,
        color: '#ffffff',
        transform: 'rotate(-15deg)'
      }}>
        {isRainy ? <CloudRain size={120} /> : <CloudSun size={120} />}
      </div>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem', borderBottom: '1px solid rgba(255, 255, 255, 0.15)', paddingBottom: '0.75rem', zIndex: 1 }}>
        <div>
          <h4 style={{ margin: 0, fontSize: '0.75rem', opacity: 0.85, textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: 700 }}>
            {titleEn}
          </h4>
          <h5 style={{ margin: '0.1rem 0 0 0', fontSize: '0.6875rem', opacity: 0.75 }}>
            {titleBn}
          </h5>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.6875rem', opacity: 0.85 }}>
          <Clock size={12} />
          <span>Updated: {updatedStr}</span>
        </div>
      </div>

      {/* Body Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem', alignItems: 'center', zIndex: 1 }}>
        {/* Left Column: Temperature and condition */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{
            backgroundColor: 'rgba(255, 255, 255, 0.18)',
            padding: '0.5rem',
            borderRadius: 'var(--radius-md)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}>
            {isRainy ? <CloudRain size={32} /> : <CloudSun size={32} />}
          </div>
          <div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.1 }}>
              {weather.temp_c}°C
            </div>
            <div style={{ fontSize: '0.8125rem', fontWeight: 600, opacity: 0.95, marginTop: '0.2rem' }}>
              {weather.condition_en} / {weather.condition_bn}
            </div>
          </div>
        </div>

        {/* Right Column: Harvesting Status */}
        <div style={{
          backgroundColor: weather.is_suitable_for_harvesting ? 'rgba(16, 185, 129, 0.22)' : 'rgba(239, 68, 68, 0.22)',
          border: weather.is_suitable_for_harvesting ? '1px solid rgba(16, 185, 129, 0.4)' : '1px solid rgba(239, 68, 68, 0.4)',
          padding: '0.5rem 0.75rem',
          borderRadius: 'var(--radius-md)',
          fontSize: '0.75rem'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontWeight: 700, fontSize: '0.75rem', marginBottom: '0.15rem' }}>
            {weather.is_suitable_for_harvesting ? <CheckCircle size={13} /> : <AlertTriangle size={13} />}
            {weather.is_suitable_for_harvesting ? 'Suitable / উপযোগী' : 'Warning / অনুপোযোগী'}
          </span>
          <span style={{ opacity: 0.9 }}>
            {weather.is_suitable_for_harvesting 
              ? 'Harvesting & farming suitable.' 
              : 'Harvesting is not advised today.'}
          </span>
        </div>
      </div>

      {/* Grid Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', zIndex: 1, backgroundColor: 'rgba(0,0,0,0.12)', padding: '0.625rem', borderRadius: 'var(--radius-md)', fontSize: '0.75rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderRight: '1px solid rgba(255,255,255,0.15)' }}>
          <span style={{ opacity: 0.75, fontSize: '0.625rem', textTransform: 'uppercase' }}>Humidity</span>
          <strong style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.15rem' }}>
            <Droplets size={12} style={{ opacity: 0.8 }} />
            {weather.humidity}%
          </strong>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', borderRight: '1px solid rgba(255,255,255,0.15)' }}>
          <span style={{ opacity: 0.75, fontSize: '0.625rem', textTransform: 'uppercase' }}>Wind</span>
          <strong style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.15rem' }}>
            <Wind size={12} style={{ opacity: 0.8 }} />
            {weather.wind_kph} kph
          </strong>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <span style={{ opacity: 0.75, fontSize: '0.625rem', textTransform: 'uppercase' }}>Rain Prob</span>
          <strong style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', marginTop: '0.15rem' }}>
            <CloudRain size={12} style={{ opacity: 0.8 }} />
            {weather.rain_probability}%
          </strong>
        </div>
      </div>

      {weather.is_fallback && (
        <div style={{ fontSize: '0.625rem', opacity: 0.6, textAlign: 'center', zIndex: 1 }}>
          * Displaying cached fallback data due to provider connection limits
        </div>
      )}
    </div>
  );
}
