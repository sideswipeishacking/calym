import { NavLink } from 'react-router-dom';
import './TrainTabs.css';

/** the training section's own navigation: workouts, warm-up, stretching */
export const TRAIN_LINKS = [
  { to: '/train', label: 'Workouts' },
  { to: '/warmup', label: 'Warm-up' },
  { to: '/stretch', label: 'Stretching' },
];

export function TrainTabs() {
  return (
    <nav className="train-tabs" aria-label="Training">
      {TRAIN_LINKS.map((l) => (
        <NavLink key={l.to} to={l.to} end className="train-tabs__link">
          {l.label}
        </NavLink>
      ))}
    </nav>
  );
}
