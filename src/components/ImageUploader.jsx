import React, { useState, useRef } from 'react';
import { UploadCloud, Trash2, Image, Loader2, AlertCircle } from 'lucide-react';
import './ImageUploader.css';

const ImageUploader = ({ 
  imageUrl = '', 
  onChange, 
  category = 'others', 
  brand = '', 
  model = '', 
  adminToken = '',
  id = 'image-uploader'
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = () => {
    setIsDragOver(false);
  };

  const uploadFile = async (file) => {
    if (!file) return;

    // Validate that file is an image
    if (!file.type.startsWith('image/')) {
      setError('Veuillez sélectionner uniquement des images (PNG, JPG, WEBP, etc.).');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      formData.append('image', file);

      // Pass category, brand, and model parameters via query string to create folders dynamically
      const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
      const url = `${apiUrl}/admin/upload-image?category=${encodeURIComponent(category)}&brand=${encodeURIComponent(brand)}&model=${encodeURIComponent(model)}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${adminToken}`
        },
        body: formData
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Erreur lors du téléchargement');
      }

      const data = await response.json();
      
      // Update parent component state with saved file url (e.g. /uploads/cars/toyota/hilux/file.jpg)
      onChange(data.url);
    } catch (err) {
      console.error('Upload Error:', err);
      setError(err.message || 'Impossible d\'envoyer le fichier au serveur.');
    } finally {
      setUploading(false);
      setIsDragOver(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      uploadFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      uploadFile(e.target.files[0]);
    }
  };

  const triggerSelect = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const removeImage = () => {
    onChange('');
    setError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Convert server-side relative path to absolute backend URL for previewing, or use as-is if external URL
  const getFullImageUrl = (url) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
    const baseUrl = apiUrl.replace('/api', '');
    return `${baseUrl}${url}`;
  };

  return (
    <div className="image-uploader-wrapper">
      <input 
        type="file" 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        accept="image/*" 
        style={{ display: 'none' }}
        id={id}
      />

      {imageUrl ? (
        <div className="image-uploader-preview glass">
          <img 
            src={getFullImageUrl(imageUrl)} 
            alt="Product Preview" 
            className="preview-img"
          />
          <div className="preview-overlay">
            <button 
              type="button" 
              className="remove-btn" 
              onClick={removeImage}
              title="Supprimer cette image"
            >
              <Trash2 size={18} />
              <span>Supprimer</span>
            </button>
          </div>
        </div>
      ) : (
        <div 
          className={`image-uploader-dropzone ${isDragOver ? 'dragover' : ''} ${uploading ? 'uploading' : ''}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={triggerSelect}
        >
          {uploading ? (
            <div className="uploader-loading">
              <Loader2 size={32} className="animate-spin text-[var(--color-primary)]" />
              <p>Téléchargement de l'image...</p>
            </div>
          ) : (
            <div className="uploader-prompt">
              <UploadCloud size={36} className="uploader-icon" />
              <p className="prompt-title">Glissez-déposez votre image ici</p>
              <p className="prompt-subtitle">ou cliquez pour parcourir les fichiers</p>
              <span className="file-hint">Format recommandé: PNG, JPG ou WEBP (Max 5MB)</span>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="uploader-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {/* Manual fallback input just in case */}
      <div className="uploader-fallback-input mt-2">
        <span className="fallback-label">Ou coller directement l'URL de l'image :</span>
        <input 
          type="text"
          className="form-input fallback-field"
          value={imageUrl}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Ex: https://images.unsplash.com/..."
        />
      </div>
    </div>
  );
};

export default ImageUploader;
