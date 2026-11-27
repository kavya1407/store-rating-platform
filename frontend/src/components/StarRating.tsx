import { Star } from 'lucide-react';
import { useState } from 'react';

interface StarRatingProps {
  value: number | null | undefined;
  onChange?: (rating: number) => void;
  disabled?: boolean;
  size?: number;
}

export function StarRating({
  value,
  onChange,
  disabled = false,
  size = 18,
}: StarRatingProps) {
  const [hovered, setHovered] = useState<number | null>(null);
  const displayValue = hovered ?? value ?? 0;

  return (
    <div className="star-group" onMouseLeave={() => setHovered(null)}>
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.round(displayValue);
        if (!onChange) {
          return (
            <Star
              key={star}
              size={size}
              fill={filled ? '#f59e0b' : 'none'}
              color={filled ? '#f59e0b' : '#cbd5e1'}
            />
          );
        }

        return (
          <button
            key={star}
            type="button"
            className={`star-btn ${filled ? 'filled' : ''}`}
            disabled={disabled}
            onMouseEnter={() => setHovered(star)}
            onClick={() => onChange(star)}
            aria-label={`Rate ${star} out of 5`}
            title={`Rate ${star} out of 5`}
          >
            <Star
              size={size}
              fill={filled ? '#f59e0b' : 'none'}
              color={filled ? '#f59e0b' : '#94a3b8'}
            />
          </button>
        );
      })}
    </div>
  );
}
