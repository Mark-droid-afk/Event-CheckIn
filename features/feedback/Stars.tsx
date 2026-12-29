export default function Stars({ value, onChange }: { value: number; onChange?: (n: number) => void }) {
  return (
    <div
      className="stars"
      role={onChange ? "radiogroup" : "img"}
      aria-label={onChange ? "Rating" : `${value} out of 5`}
    >
      {[1, 2, 3, 4, 5].map((n) => {
        const star = (
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill={n <= value ? "currentColor" : "none"}
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2L3 9.6l6.2-.9z" />
          </svg>
        );
        return onChange ? (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            onClick={() => onChange(n)}
          >
            {star}
          </button>
        ) : (
          <span key={n}>{star}</span>
        );
      })}
    </div>
  );
}
