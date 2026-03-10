// components/ui/StarRating.tsx

interface Props {
  rating: number;
  size?: "sm" | "md";
}

export function StarRating({ rating, size = "md" }: Props) {
  const stars = [1, 2, 3, 4, 5];
  const fontSize = size === "sm" ? "text-xs" : "text-sm";

  return (
    <div className={`flex items-center gap-0.5 ${fontSize}`}>
      {stars.map((star) => (
        <span
          key={star}
          className={star <= Math.round(rating) ? "text-yellow-400" : "text-gray-200"}
        >
          ★
        </span>
      ))}
    </div>
  );
}