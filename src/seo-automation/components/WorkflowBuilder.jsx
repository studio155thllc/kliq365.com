import { useState, useEffect } from 'react';
import { Plus, Play, Save, Trash2, GripVertical, AlertCircle } from 'lucide-react';
import { databaseService, apiService } from '../services';

const nodeTypes = [
  { id: 'trigger', label: 'Trigger', color: 'blue', icon: '⚡' },
  { id: 'llm', label: 'LLM (ChatGPT/Claude)', color: 'purple', icon: '🤖' },
  { id: 'scraper', label: 'Web Scraper', color: 'green', icon: '🕷️' },
  { id: 'analyzer', label: 'SEO Analyzer', color: 'orange', icon: '📊' },
  { id: 'formatter', label: 'Formatter', color: 'pink', icon: '✏️' },
  { id: 'export', label: 'Export', color: 'gray', icon: '📤' },
];

function WorkflowBuilder() {
  const [workflows, setWorkflows] = useState([]);
  const [selectedWorkflow, setSelectedWorkflow] = useState(null);
  const [isBuilding, setIsBuilding] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadWorkflows();
  }, []);

  const loadWorkflows = async () => {
    setIsLoading(true);
    try {
      const loadedWorkflows = await databaseService.getWorkflows();
      if (loadedWorkflows.length === 0) {
        // Add default workflows
        const defaults = [
          {
            name: 'Auto Content Editor',
            description: 'Automatically proofread and edit blog posts',
            nodes: [
              { id: 'n1', type: 'trigger', label: 'New Blog Post' },
              { id: 'n2', type: 'llm', label: 'ChatGPT Editor', config: { task: 'edit' } },
              { id: 'n3', type: 'export', label: 'Save to CMS' },
            ],
            active: true,
          },
          {
            name: 'Keyword Analysis Workflow',
            description: 'Scrape SERP and analyze keyword data',
            nodes: [
              { id: 'n1', type: 'trigger', label: 'Keyword List' },
              { id: 'n2', type: 'scraper', label: 'SERP Scraper' },
              { id: 'n3', type: 'analyzer', label: 'Keyword Analyzer' },
              { id: 'n4', type: 'export', label: 'Export to Sheet' },
            ],
            active: true,
          },
        ];
        for (const workflow of defaults) {
          await databaseService.saveWorkflow(workflow);
        }
        setWorkflows(await databaseService.getWorkflows());
      } else {
        setWorkflows(loadedWorkflows);
      }
    } catch (err) {
      console.error('Error loading workflows:', err);
      setError('Failed to load workflows');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateWorkflow = () => {
    const newWorkflow = {
      name: 'New Workflow',
      description: 'Click to edit',
      nodes: [],
      active: false,
    };
    setSelectedWorkflow(newWorkflow);
    setIsBuilding(true);
  };

  const handleSaveWorkflow = async () => {
    if (!selectedWorkflow) return;
    
    setIsSaving(true);
    setError(null);
    
    try {
      const saved = await databaseService.saveWorkflow(selectedWorkflow);
      await loadWorkflows();
      setSelectedWorkflow(saved);
      setIsSaving(false);
    } catch (err) {
      console.error('Error saving workflow:', err);
      setError('Failed to save workflow');
      setIsSaving(false);
    }
  };

  const handleAddNode = (nodeType) => {
    if (!selectedWorkflow) return;
    
    const newNode = {
      id: `n${Date.now()}`,
      type: nodeType.id,
      label: nodeType.label,
      config: {},
    };

    setSelectedWorkflow({
      ...selectedWorkflow,
      nodes: [...selectedWorkflow.nodes, newNode],
    });
  };

  const handleDeleteNode = (nodeId) => {
    if (!selectedWorkflow) return;
    
    setSelectedWorkflow({
      ...selectedWorkflow,
      nodes: selectedWorkflow.nodes.filter(n => n.id !== nodeId),
    });
  };

  const handleDeleteWorkflow = async (workflowId) => {
    if (!confirm('Are you sure you want to delete this workflow?')) return;
    
    try {
      await databaseService.deleteWorkflow(workflowId);
      await loadWorkflows();
      if (selectedWorkflow?.id === workflowId) {
        setSelectedWorkflow(null);
        setIsBuilding(false);
      }
    } catch (err) {
      console.error('Error deleting workflow:', err);
      setError('Failed to delete workflow');
    }
  };

  const handleTestWorkflow = async () => {
    if (!selectedWorkflow || !selectedWorkflow.id) {
      alert('Please save the workflow first before testing');
      return;
    }
    
    try {
      const result = await apiService.executeWorkflow(selectedWorkflow.id, 'Test input');
      alert('Workflow executed successfully! Check console for details.');
      console.log('Workflow result:', result);
    } catch (err) {
      console.error('Workflow execution error:', err);
      alert('Workflow execution failed: ' + err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Workflow Builder</h2>
          <p className="text-gray-600">Create AI-powered automation workflows</p>
        </div>
        <button
          onClick={handleCreateWorkflow}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2"
        >
          <Plus className="w-5 h-5" />
          New Workflow
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Workflow List */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="font-semibold text-gray-900">Your Workflows</h3>
          <div className="space-y-3">
            {workflows.map((workflow) => (
              <div
                key={workflow.id}
                onClick={() => {
                  setSelectedWorkflow(workflow);
                  setIsBuilding(true);
                  setError(null);
                }}
                className={`p-4 rounded-lg border-2 cursor-pointer transition ${
                  selectedWorkflow?.id === workflow.id
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-medium text-gray-900">{workflow.name}</h4>
                  <span className={`px-2 py-1 text-xs rounded ${
                    workflow.active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                  }`}>
                    {workflow.active ? 'Active' : 'Draft'}
                  </span>
                </div>
                <p className="text-sm text-gray-600 mb-3">{workflow.description}</p>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span>{workflow.nodes.length} nodes</span>
                  <span>•</span>
                  <span>Last run: {workflow.lastRun ? new Date(workflow.lastRun).toLocaleString() : 'Never'}</span>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteWorkflow(workflow.id);
                  }}
                  className="mt-2 px-2 py-1 text-xs text-red-600 hover:bg-red-50 rounded"
                >
                  Delete
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Workflow Canvas */}
        <div className="lg:col-span-2">
          {isBuilding && selectedWorkflow ? (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">{selectedWorkflow.name}</h3>
                  <p className="text-sm text-gray-600">{selectedWorkflow.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  {error && (
                    <div className="text-sm text-red-600 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}
                  <button
                    onClick={handleTestWorkflow}
                    disabled={!selectedWorkflow?.id}
                    className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition flex items-center gap-2 disabled:opacity-50"
                  >
                    <Play className="w-4 h-4" />
                    Test
                  </button>
                  <button
                    onClick={handleSaveWorkflow}
                    disabled={isSaving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition flex items-center gap-2 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    {isSaving ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>

              {/* Node Palette */}
              <div className="mb-6">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Add Node</h4>
                <div className="flex flex-wrap gap-2">
                  {nodeTypes.map((type) => (
                    <button
                      key={type.id}
                      onClick={() => handleAddNode(type)}
                      className={`px-3 py-2 rounded-lg border-2 border-dashed transition ${
                        type.color === 'blue' ? 'border-blue-300 hover:border-blue-500 hover:bg-blue-50' :
                        type.color === 'purple' ? 'border-purple-300 hover:border-purple-500 hover:bg-purple-50' :
                        type.color === 'green' ? 'border-green-300 hover:border-green-500 hover:bg-green-50' :
                        type.color === 'orange' ? 'border-orange-300 hover:border-orange-500 hover:bg-orange-50' :
                        type.color === 'pink' ? 'border-pink-300 hover:border-pink-500 hover:bg-pink-50' :
                        'border-gray-300 hover:border-gray-500 hover:bg-gray-50'
                      }`}
                    >
                      <span className="mr-2">{type.icon}</span>
                      {type.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Workflow Nodes */}
              <div className="space-y-4">
                <h4 className="text-sm font-medium text-gray-700 mb-3">Workflow Steps</h4>
                {selectedWorkflow.nodes.length === 0 ? (
                  <div className="text-center py-12 border-2 border-dashed border-gray-300 rounded-lg">
                    <p className="text-gray-500">Add nodes to build your workflow</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedWorkflow.nodes.map((node, index) => {
                      const nodeType = nodeTypes.find((t) => t.id === node.type);
                      return (
                        <div key={node.id} className="flex items-center gap-4">
                          <div className="flex items-center gap-3 flex-1 p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <GripVertical className="w-5 h-5 text-gray-400" />
                            <div className={`w-3 h-3 rounded-full ${
                              nodeType?.color === 'blue' ? 'bg-blue-500' :
                              nodeType?.color === 'purple' ? 'bg-purple-500' :
                              nodeType?.color === 'green' ? 'bg-green-500' :
                              nodeType?.color === 'orange' ? 'bg-orange-500' :
                              nodeType?.color === 'pink' ? 'bg-pink-500' :
                              'bg-gray-500'
                            }`} />
                            <span className="font-medium text-gray-900">{node.label}</span>
                          </div>
                          {index < selectedWorkflow.nodes.length - 1 && (
                            <div className="w-0.5 h-8 bg-gray-300 mx-2" />
                          )}
                          <button
                            onClick={() => handleDeleteNode(node.id)}
                            className="p-2 text-red-600 hover:bg-red-50 rounded"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
              <p className="text-gray-500 mb-4">Select a workflow or create a new one to start building</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default WorkflowBuilder;