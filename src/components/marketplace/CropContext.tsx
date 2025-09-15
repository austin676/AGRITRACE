import { createContext, useState, useContext, ReactNode } from "react";

interface Crop {
  id: number;
  crop: string;
  quantity: number;
  photo: string;
  farmer: string;
}

interface CropContextType {
  crops: Crop[];
  addCrop: (crop: Crop) => void;
  buyCrop: (id: number, qty: number) => void;
}

const CropContext = createContext<CropContextType | undefined>(undefined);

export function CropProvider({ children }: { children: ReactNode }) {
  const [crops, setCrops] = useState<Crop[]>([]);

  const addCrop = (crop: Crop) => {
    setCrops((prev) => [...prev, { ...crop, id: Date.now() }]);
  };

  const buyCrop = (id: number, qty: number) => {
    setCrops((prev) =>
      prev.map((c) =>
        c.id === id
          ? { ...c, quantity: c.quantity - qty >= 0 ? c.quantity - qty : 0 }
          : c
      )
    );
  };

  return (
    <CropContext.Provider value={{ crops, addCrop, buyCrop }}>
      {children}
    </CropContext.Provider>
  );
}

export function useCrops() {
  const context = useContext(CropContext);
  if (!context) throw new Error("useCrops must be used within CropProvider");
  return context;
}
