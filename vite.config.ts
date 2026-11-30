import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'lucide-react'],
          'data-math': ['./src/data/mathData.ts'],
          'data-vietnamese': ['./src/data/vietnameseData.ts'],
          'data-english': ['./src/data/englishData.ts'],
          'data-other': [
            './src/data/scienceSocialData.ts',
            './src/data/ethicsData.ts',
            './src/data/techInfoData.ts',
            './src/data/supplementaryData.ts',
            './src/data/curriculumMap.ts',
          ],
        },
      },
    },
  },
});
