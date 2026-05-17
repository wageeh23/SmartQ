import { useRef, useState } from 'react';
import { Upload, Link, X, Image } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const API = '/api';

/**
 * ImageUploader — supports both URL input and file browse/upload
 * Props:
 *   value      : current image URL string
 *   onChange   : (url: string) => void
 *   label      : string  (optional)
 *   placeholder: string  (optional)
 */
export default function ImageUploader({ value, onChange, label, placeholder = 'https://...' }) {
  const fileRef = useRef(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState('url'); // 'url' | 'file'

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setUploading(true);

    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('image', file);

      const res = await fetch(`${API}/admin/upload`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.message);
      onChange(data.url);
      setMode('url');
    } catch (err) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && <label className="text-xs text-gray-400 block">{label}</label>}

      {/* Mode tabs */}
      <div className="flex gap-1 p-1 bg-gray-900 rounded-lg w-fit">
        <button type="button" onClick={() => setMode('url')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            mode === 'url' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'
          }`}>
          <Link className="w-3 h-3" /> URL
        </button>
        <button type="button" onClick={() => setMode('file')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
            mode === 'file' ? 'bg-gray-700 text-white' : 'text-gray-500 hover:text-gray-300'
          }`}>
          <Upload className="w-3 h-3" /> Upload
        </button>
      </div>

      <div className="flex gap-3 items-start">
        <div className="flex-1">
          <AnimatePresence mode="wait">
            {mode === 'url' ? (
              <motion.input
                key="url"
                initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                className="admin-input w-full"
                value={value || ''}
                onChange={e => onChange(e.target.value)}
                placeholder={placeholder}
              />
            ) : (
              <motion.div
                key="file"
                initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
              >
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleFile} />
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className={`w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border-2 border-dashed text-sm font-medium transition-all ${
                    uploading
                      ? 'border-primary-yellow/40 text-primary-yellow/60 cursor-wait'
                      : 'border-gray-700 text-gray-400 hover:border-primary-yellow/50 hover:text-primary-yellow cursor-pointer'
                  }`}
                >
                  {uploading ? (
                    <><motion.span animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }} className="inline-block"><Upload className="w-4 h-4" /></motion.span> Uploading...</>
                  ) : (
                    <><Upload className="w-4 h-4" /> Browse & Upload Image</>
                  )}
                </motion.button>
                {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Preview */}
        <div className="flex-shrink-0 w-16 h-16 rounded-xl border border-gray-700 overflow-hidden bg-gray-900 flex items-center justify-center relative">
          {value ? (
            <>
              <img src={value} alt="" className="w-full h-full object-cover" />
              <button type="button" onClick={() => onChange('')}
                className="absolute top-0.5 right-0.5 w-4 h-4 bg-red-500 rounded-full flex items-center justify-center hover:bg-red-400 transition-colors">
                <X className="w-2.5 h-2.5 text-white" />
              </button>
            </>
          ) : (
            <Image className="w-6 h-6 text-gray-600" />
          )}
        </div>
      </div>
    </div>
  );
}
