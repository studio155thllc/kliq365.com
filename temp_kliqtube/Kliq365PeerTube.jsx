/**
 * Kliq365 PeerTube Integration Component
 * Proprietary Software - Copyright © 2026 Kliq365.com
 * All Rights Reserved
 */

import React, { useState, useEffect, useCallback } from 'react';
import './Kliq365PeerTube.css';

const Kliq365PeerTube = ({ 
  apiUrl = 'http://localhost:3000',
  instanceUrl,
  enableAnalytics = true,
  theme = 'kliq365'
}) => {
  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [viewMode, setViewMode] = useState('recent');
  const [config, setConfig] = useState(null);

  // Fetch configuration
  useEffect(() => {
    fetchConfig();
  }, []);

  // Fetch categories
  useEffect(() => {
    if (config) {
      fetchCategories();
    }
  }, [config]);

  // Fetch videos based on view mode
  useEffect(() => {
    if (config) {
      if (viewMode === 'recent') {
        fetchVideos();
      } else if (viewMode === 'trending') {
        fetchTrendingVideos();
      }
    }
  }, [page, selectedCategory, viewMode, config]);

  const fetchConfig = async () => {
    try {
      const response = await fetch(`${apiUrl}/api/config`);
      const data = await response.json();
      if (data.success) {
        setConfig(data.data);
      }
    } catch (error) {
      console.error('Error fetching config:', error);
    }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`${apiUrl}/api/categories`);
      const data = await response.json();
      if (data.success) {
        const categoryArray = Object.entries(data.data).map(([id, label]) => ({
          id,
          label
        }));
        setCategories(categoryArray);
      }
    } catch (error) {
      console.error('Error fetching categories:', error);
    }
  };

  const fetchVideos = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        count: '12'
      });

      if (selectedCategory) {
        params.append('categoryOneOf', selectedCategory);
      }

      const response = await fetch(`${apiUrl}/api/videos?${params}`);
      const data = await response.json();
      
      if (data.success) {
        setVideos(data.data);
        setTotalPages(data.totalPages);
      } else {
        setError('Failed to load videos');
      }
    } catch (error) {
      console.error('Error fetching videos:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const fetchTrendingVideos = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${apiUrl}/api/videos/trending?page=${page}&count=12`);
      const data = await response.json();
      
      if (data.success) {
        setVideos(data.data);
      } else {
        setError('Failed to load trending videos');
      }
    } catch (error) {
      console.error('Error fetching trending videos:', error);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const searchVideos = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      setViewMode('recent');
      setPage(1);
      return;
    }

    setViewMode('search');
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(
        `${apiUrl}/api/videos/search?query=${encodeURIComponent(searchQuery)}&page=${page}&count=12`
      );
      const data = await response.json();
      
      if (data.success) {
        setVideos(data.data);
      } else {
        setError('Search failed');
      }
    } catch (error) {
      console.error('Error searching videos:', error);
      setError('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVideoClick = useCallback((video) => {
    setSelectedVideo(video);
    
    // Track analytics
    if (enableAnalytics && config?.features?.enableAnalytics) {
      trackVideoView(video.uuid);
    }
  }, [enableAnalytics, config]);

  const trackVideoView = async (uuid) => {
    try {
      await fetch(`${apiUrl}/api/videos/${uuid}`, {
        method: 'GET'
      });
    } catch (error) {
      console.error('Error tracking video view:', error);
    }
  };

  const formatDuration = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
  };

  const formatViews = (views) => {
    if (views >= 1000000) {
      return `${(views / 1000000).toFixed(1)}M`;
    } else if (views >= 1000) {
      return `${(views / 1000).toFixed(1)}K`;
    }
    return views.toString();
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;
    return `${Math.floor(diffDays / 365)} years ago`;
  };

  const handleCategoryChange = (e) => {
    setSelectedCategory(e.target.value);
    setPage(1);
  };

  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    setPage(1);
    setSearchQuery('');
  };

  if (!config) {
    return (
      <div className="kliq365-loading">
        <div className="kliq365-spinner"></div>
        <p>Loading Kliq365 Video Platform...</p>
      </div>
    );
  }

  return (
    <div className={`kliq365-peertube ${theme}`}>
      {/* Header with Branding */}
      <header className="kliq365-header">
        <div className="kliq365-brand">
          <img src={config.branding.logoUrl} alt="Kliq365" className="kliq365-logo" />
          <h1>{config.app.name}</h1>
        </div>
        
        <div className="kliq365-controls">
          <div className="kliq365-view-modes">
            <button 
              className={`kliq365-mode-btn ${viewMode === 'recent' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('recent')}
            >
              Recent
            </button>
            <button 
              className={`kliq365-mode-btn ${viewMode === 'trending' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('trending')}
            >
              🔥 Trending
            </button>
          </div>

          <select 
            value={selectedCategory} 
            onChange={handleCategoryChange}
            className="kliq365-category-select"
          >
            <option value="">All Categories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.label}</option>
            ))}
          </select>
        </div>

        <form onSubmit={searchVideos} className="kliq365-search-form">
          <input
            type="text"
            placeholder="Search videos on Kliq365..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="kliq365-search-input"
          />
          <button type="submit" className="kliq365-search-button">
            🔍 Search
          </button>
        </form>
      </header>

      {/* Video Player Modal */}
      {selectedVideo && (
        <div className="kliq365-modal-overlay" onClick={() => setSelectedVideo(null)}>
          <div className="kliq365-modal-content" onClick={(e) => e.stopPropagation()}>
            <button 
              className="kliq365-close-button"
              onClick={() => setSelectedVideo(null)}
              aria-label="Close"
            >
              ×
            </button>
            
            <div className="kliq365-player-wrapper">
              <iframe
                src={`${instanceUrl}/videos/embed/${selectedVideo.uuid}?autoplay=1`}
                allowFullScreen
                sandbox="allow-same-origin allow-scripts allow-popups"
                title={selectedVideo.name}
              />
            </div>
            
            <div className="kliq365-video-details">
              <h2>{selectedVideo.name}</h2>
              
              <div className="kliq365-video-stats">
                <span>👁️ {formatViews(selectedVideo.views)} views</span>
                <span>•</span>
                <span>👍 {selectedVideo.likes} likes</span>
                <span>•</span>
                <span>📅 {formatDate(selectedVideo.publishedAt)}</span>
              </div>
              
              <div className="kliq365-channel-info">
                {selectedVideo.channel.avatar && (
                  <img 
                    src={`${instanceUrl}${selectedVideo.channel.avatar.path}`} 
                    alt={selectedVideo.channel.displayName}
                    className="kliq365-channel-avatar"
                  />
                )}
                <div>
                  <span className="kliq365-channel-name">
                    {selectedVideo.channel.displayName}
                  </span>
                  <span className="kliq365-powered-by">
                    Powered by {config.app.name}
                  </span>
                </div>
              </div>
              
              {selectedVideo.description && (
                <div className="kliq365-description">
                  <p>{selectedVideo.description}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Error Message */}
      {error && (
        <div className="kliq365-error">
          <span>⚠️</span> {error}
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="kliq365-loading">
          <div className="kliq365-spinner"></div>
          <p>Loading videos...</p>
        </div>
      ) : (
        <>
          {/* No Results */}
          {videos.length === 0 ? (
            <div className="kliq365-no-results">
              <p>No videos found</p>
            </div>
          ) : (
            <>
              {/* Video Grid */}
              <div className="kliq365-video-grid">
                {videos.map((video) => (
                  <div 
                    key={video.uuid} 
                    className="kliq365-video-card"
                    onClick={() => handleVideoClick(video)}
                  >
                    <div className="kliq365-thumbnail-container">
                      <img 
                        src={video.thumbnailPath ? `${instanceUrl}${video.thumbnailPath}` : '/placeholder.jpg'}
                        alt={video.name}
                        className="kliq365-thumbnail"
                        loading="lazy"
                      />
                      <span className="kliq365-duration">
                        {formatDuration(video.duration)}
                      </span>
                      <div className="kliq365-overlay">
                        <span className="kliq365-play-icon">▶</span>
                      </div>
                    </div>
                    
                    <div className="kliq365-video-info">
                      <h3 className="kliq365-video-title">{video.name}</h3>
                      <p className="kliq365-channel-name">
                        {video.channel.displayName}
                      </p>
                      <div className="kliq365-video-meta">
                        <span>{formatViews(video.views)} views</span>
                        <span>•</span>
                        <span>{formatDate(video.publishedAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="kliq365-pagination">
                  <button 
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="kliq365-page-btn"
                  >
                    ← Previous
                  </button>
                  <span className="kliq365-page-info">
                    Page {page} of {totalPages}
                  </span>
                  <button 
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                    className="kliq365-page-btn"
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Footer */}
      <footer className="kliq365-footer">
        <p>{config.app.copyright}</p>
        <p>
          <a href={config.app.website} target="_blank" rel="noopener noreferrer">
            Visit {config.app.website}
          </a>
        </p>
      </footer>
    </div>
  );
};

export default Kliq365PeerTube;
