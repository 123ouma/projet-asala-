import { useReducedMotion } from 'framer-motion';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Occupation } from '../../types';
import { labels } from '../../utils/format';
import { EmptyState } from '../common/UI';
const colors = ['#172337', '#C6A15B', '#B6C8BE'];
const tooltipStyle = {
  background: '#fff',
  border: '1px solid #eae3d8',
  borderRadius: 12,
  fontSize: 12,
  boxShadow: '0 8px 30px #17233712',
};
const shortDate = (value: string) => `${value.slice(8, 10)}/${value.slice(5, 7)}`;
export default function OccupationCharts({ data }: { data: Occupation }) {
  const reduced = useReducedMotion();
  const statuses = Object.entries(data.reservationsParStatut).map(([name, value]) => ({
    name: labels[name],
    value,
  }));
  const byType = Object.entries(data.occupationParType).map(([type, value]) => ({
    name: labels[type],
    taux: value.tauxOccupation,
  }));
  const hasStays = statuses.some((s) => s.value > 0);
  return (
    <div className="charts-grid">
      <section className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">L’ÉQUILIBRE DE VOTRE HÔTEL</p>
            <h3>Évolution de l’occupation</h3>
          </div>
          <span className="chart-key">
            <i />
            Taux d’occupation
          </span>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.evolution} margin={{ top: 15, right: 12, left: -20, bottom: 5 }}>
              <defs>
                <linearGradient id="occupationFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#C6A15B" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#C6A15B" stopOpacity={0.01} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 5" vertical={false} stroke="#EAE8E3" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#858585' }}
                minTickGap={30}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#858585' }}
              />
              <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => shortDate(String(v))} />
              <Area
                name="Occupation (%)"
                type="monotone"
                dataKey="tauxOccupation"
                stroke="#BA9450"
                strokeWidth={2.5}
                fill="url(#occupationFill)"
                isAnimationActive={!reduced}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">CHAQUE SÉJOUR COMPTE</p>
            <h3>Réservations par statut</h3>
          </div>
        </div>
        {hasStays ? (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statuses}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={60}
                  outerRadius={88}
                  paddingAngle={5}
                  stroke="none"
                  isAnimationActive={!reduced}
                >
                  {statuses.map((item, i) => (
                    <Cell key={item.name} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
                <Legend
                  iconType="circle"
                  iconSize={8}
                  wrapperStyle={{ fontSize: 11, paddingTop: 10 }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="chart-empty">
            <EmptyState
              title="Aucun séjour sur cette période"
              description="La répartition apparaîtra avec les réservations."
            />
          </div>
        )}
      </section>
      <section className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">LES PRÉFÉRENCES DE VOS INVITÉS</p>
            <h3>Occupation par catégorie</h3>
          </div>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byType} margin={{ top: 10, right: 15, left: -20, bottom: 0 }}>
              <CartesianGrid vertical={false} strokeDasharray="3 5" stroke="#EAE8E3" />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12, fill: '#858585' }}
              />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#858585' }}
              />
              <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f7f5f0' }} />
              <Bar
                dataKey="taux"
                name="Occupation (%)"
                fill="#172337"
                radius={[5, 5, 0, 0]}
                maxBarSize={46}
                isAnimationActive={!reduced}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
      <section className="panel chart-panel">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">LE RYTHME DES ARRIVÉES</p>
            <h3>Réservations par jour d’arrivée</h3>
          </div>
        </div>
        <div className="chart-container">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data.reservationsParPeriode}
              margin={{ top: 10, right: 15, left: -20, bottom: 0 }}
            >
              <CartesianGrid vertical={false} strokeDasharray="3 5" stroke="#EAE8E3" />
              <XAxis
                dataKey="date"
                tickFormatter={shortDate}
                axisLine={false}
                tickLine={false}
                minTickGap={25}
                tick={{ fontSize: 11, fill: '#858585' }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: '#858585' }}
              />
              <Tooltip
                contentStyle={tooltipStyle}
                labelFormatter={(v) => shortDate(String(v))}
                cursor={{ fill: '#f7f5f0' }}
              />
              <Bar
                dataKey="reservations"
                name="Réservations"
                fill="#C6A15B"
                radius={[3, 3, 0, 0]}
                maxBarSize={28}
                isAnimationActive={!reduced}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
}
