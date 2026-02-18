import { useState } from 'react';
import { Wand2, Download, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiService } from '../services';

function CopyEditor() {
  const [inputText, setInputText] = useState('');
  const [editedText, setEditedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [error, setError] = useState(null);

  const handleEdit = async () => {
    if (!inputText.trim()) return;
    
    setIsProcessing(true);
    setError(null);
    
    try {
      const result = await apiService.editContent(inputText, {
        saveToHistory: true,
      });
      
      setEditedText(result.editedContent);
      setSuggestions(result.suggestions || []);
    } catch (err) {
      console.error('Content editing error:', err);
      setError(err.message || 'Failed to edit content. Please check your API keys in Settings.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setInputText(event.target.result);
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Copy Editor</h2>
          <p className="text-gray-600">Automatically proofread and edit your content</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 cursor-pointer transition flex items-center gap-2">
            <Upload className="w-4 h-4" />
            Upload File
            <input type="file" className="hidden" onChange={handleFileUpload} accept=".txt,.doc,.docx" />
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Input */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Original Content</h3>
            <span className="text-sm text-gray-500">{inputText.length} characters</span>
          </div>
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Paste your content here or upload a file..."
            className="w-full h-96 p-4 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
          {error && (
            <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm text-red-800 font-medium">Error</p>
                <p className="text-sm text-red-600">{error}</p>
              </div>
            </div>
          )}
          <button
            onClick={handleEdit}
            disabled={!inputText.trim() || isProcessing}
            className="mt-4 w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition flex items-center justify-center gap-2"
          >
            <Wand2 className="w-5 h-5" />
            {isProcessing ? 'Processing...' : 'Edit with AI'}
          </button>
        </div>

        {/* Output */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Edited Content</h3>
            {editedText && (
              <button className="px-3 py-1 text-sm bg-green-100 text-green-700 rounded-lg flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" />
                Ready
              </button>
            )}
          </div>
          <div className="w-full h-96 p-4 border border-gray-300 rounded-lg bg-gray-50 overflow-y-auto">
            {editedText ? (
              <div className="prose max-w-none">
                <p className="whitespace-pre-wrap text-gray-900">{editedText}</p>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-gray-400">
                Edited content will appear here
              </div>
            )}
          </div>
          {editedText && (
            <button className="mt-4 w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center justify-center gap-2">
              <Download className="w-5 h-5" />
              Download Edited Content
            </button>
          )}
        </div>
      </div>

      {/* Suggestions */}
      {suggestions.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Improvements Made</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {suggestions.map((suggestion, index) => (
              <div key={index} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700 capitalize">{suggestion.type}</span>
                  <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">{suggestion.count}</span>
                </div>
                <p className="text-sm text-gray-600">{suggestion.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default CopyEditor;