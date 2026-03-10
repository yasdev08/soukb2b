// components/supplier/WilayaFilter.tsx

"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { WILAYAS } from "@/types";

interface Props {
  selected?: string;
}

export function WilayaFilter({ selected }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value) {
      params.set("wilaya", e.target.value);
    } else {
      params.delete("wilaya");
    }
    params.delete("page"); // reset pagination on filter change
    router.push(`/fournisseurs?${params.toString()}`);
  }

  return (
    <div>
      <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
        Wilaya
      </h3>
      <select
        value={selected || ""}
        onChange={handleChange}
        className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
      >
        <option value="">Toutes les wilayas</option>
        {WILAYAS.map((wilaya) => (
          <option key={wilaya} value={wilaya}>
            {wilaya}
          </option>
        ))}
      </select>
    </div>
  );
}
