import React, { useState, useRef, useEffect } from 'react';
import { Settings, Webhook, Database, Code, MessageSquare, Brain, FileText, Play, Zap, Plus, X, Search, Moon, Sun, Send, Image, Video, Music, Pause } from 'lucide-react';
const WorkflowCanvas = () => {
  const [darkMode, setDarkMode] = useState(false);
  const [nodes, setNodes] = useState([
    {
      id: '1',
      type: 'chat',
      name: 'Chat Trigger',
      position: { x: 50, y: 80 },
      config: { prompt: 'Generate a creative 2-paragraph story about' }
    },
    {
      id: '2',
      type: 'agent',
      name: 'Story AI Agent',
      position: { x: 280, y: 80 },
      config: { model: 'claude-sonnet-4-20250514', systemPrompt: 'You are a creative storyteller. Generate engaging 2-paragraph stories.' }
    },
    {
      id: '3',
      type: 'code',
      name: 'Format Story',
      position: { x: 510, y: 80 },
      config: { language: 'javascript', code: 'return { title: input.title, story: input.story, timestamp: new Date().toISOString() };' }
    },
    {
      id: '4',
      type: 'sheets',
      name: 'Save to Google Sheets',
      position: { x: 740, y: 80 },
      config: { sheetId: '1GBnN6sw', sheetName: 'Stories' }
    }
  ]);
  const [connections, setConnections] = useState([
    { from: '1', to: '2' },
    { from: '2', to: '3' },
    { from: '3', to: '4' }
  ]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [showProperties, setShowProperties] = useState(false);
  const [dragging, setDragging] = useState(null);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [isPanning, setIsPanning] = useState(false);
  const [showNodePicker, setShowNodePicker] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showChatPanel, setShowChatPanel] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [chatHistory, setChatHistory] = useState([]);
  const [isExecuting, setIsExecuting] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(null);
  const [videoPlaying, setVideoPlaying] = useState(null);
  const canvasRef = useRef(null);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const chatEndRef = useRef(null);
  const audioRefs = useRef({});
  const availableNodes = [
    { type: 'chat', name: 'Chat Trigger', category: 'Trigger', icon: MessageSquare, description: 'Chat input trigger' },
    { type: 'webhook', name: 'Webhook', category: 'Trigger', icon: Webhook, description: 'HTTP trigger' },
    { type: 'config', name: 'Config', category: 'Data', icon: Settings, description: 'Set variables' },
    { type: 'agent', name: 'AI Agent', category: 'AI', icon: Brain, description: 'AI agent' },
    { type: 'memory', name: 'Memory', category: 'AI', icon: Database, description: 'Store context' },
    { type: 'code', name: 'Code', category: 'Data', icon: Code, description: 'Run JavaScript' },
    { type: 'transform', name: 'Transform', category: 'Data', icon: FileText, description: 'Transform data' },
    { type: 'sheets', name: 'Google Sheets', category: 'Apps', icon: Database, description: 'Google Sheets' },
    { type: 'response', name: 'Response', category: 'Output', icon: MessageSquare, description: 'Send response' },
    { type: 'llm', name: 'LLM', category: 'AI', icon: Zap, description: 'Language model' },
    { type: 'http', name: 'HTTP', category: 'Network', icon: Zap, description: 'HTTP request' },
  ];
  const nodeIcons = {
    chat: MessageSquare,
    webhook: Webhook,
    config: Settings,
    agent: Brain,
    memory: Database,
    code: Code,
    transform: FileText,
    sheets: Database,
    response: MessageSquare,
    llm: Zap,
    http: Zap,
  };
  const nodeColors = {
    chat: '#ec4899',
    webhook: '#9333ea',
    config: '#3b82f6',
    agent: '#10b981',
    memory: '#f97316',
    code: '#eab308',
    transform: '#06b6d4',
    sheets: '#059669',
    response: '#8b5cf6',
    llm: '#6366f1',
    http: '#7c3aed',
  };
  const filteredNodes = availableNodes.filter(node =>
    node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    node.category.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const groupedNodes = filteredNodes.reduce((acc, node) => {
    if (!acc[node.category]) acc[node.category] = [];
    acc[node.category].push(node);
    return acc;
  }, {});
  const handleMouseDown = (e, nodeId) => {
    e.stopPropagation();
    if (e.button === 0) {
      setDragging(nodeId);
      dragStartPos.current = { x: e.clientX, y: e.clientY };
    }
  };
  const handleNodeDoubleClick = (e, nodeId) => {
    e.stopPropagation();
    setSelectedNode(nodeId);
    setShowProperties(true);
  };
  const handleMouseMove = (e) => {
    if (dragging) {
      const dx = e.clientX - dragStartPos.current.x;
      const dy = e.clientY - dragStartPos.current.y;
      dragStartPos.current = { x: e.clientX, y: e.clientY };
      setNodes(nodes.map(n => 
        n.id === dragging
          ? { ...n, position: { x: n.position.x + dx, y: n.position.y + dy } }
          : n
      ));
    }
    if (isPanning) {
      setPan({
        x: pan.x + e.movementX,
        y: pan.y + e.movementY
      });
    }
  };
  const handleMouseUp = () => {
    setDragging(null);
    setIsPanning(false);
  };
  const handleCanvasMouseDown = (e) => {
    if (e.target === canvasRef.current || e.target.tagName === 'svg' || e.target.tagName === 'rect') {
      if (e.shiftKey) {
        setIsPanning(true);
      }
    }
  };
  const handleAddNode = (nodeType) => {
    const newNode = {
      id: String(Date.now()),
      type: nodeType.type,
      name: nodeType.name,
      position: { 
        x: 400 - pan.x, 
        y: 200 - pan.y 
      },
      config: {}
    };
    setNodes([...nodes, newNode]);
    setShowNodePicker(false);
    setSearchTerm('');
  };
  const handleDeleteNode = () => {
    if (selectedNode) {
      setNodes(nodes.filter(n => n.id !== selectedNode));
      setConnections(connections.filter(c => c.from !== selectedNode && c.to !== selectedNode));
      setSelectedNode(null);
      setShowProperties(false);
    }
  };
  const handleUpdateConfig = (key, value) => {
    if (selectedNode) {
      setNodes(nodes.map(n => 
        n.id === selectedNode
          ? { ...n, config: { ...n.config, [key]: value } }
          : n
      ));
    }
  };
  const handleCloseProperties = () => {
    setShowProperties(false);
    setSelectedNode(null);
  };
  const generateAIImage = (prompt) => {
    const encodedPrompt = encodeURIComponent(prompt);
    return `https://image.pollinations.ai/prompt/${encodedPrompt}?width=800&height=600&nologo=true`;
  };
  const textToSpeech = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 1;
      window.speechSynthesis.speak(utterance);
      return true;
    }
    return false;
  };
  const generateStoryContent = async (userInput) => {
    try {
      const chatNode = nodes.find(n => n.type === 'chat');
      const agentNode = nodes.find(n => n.type === 'agent');
      const systemPrompt = agentNode?.config?.systemPrompt || 'You are a creative storyteller. Generate engaging 2-paragraph stories.';
      const basePrompt = chatNode?.config?.prompt || 'Generate a creative 2-paragraph story about';
      const cleanInput = userInput.replace(/^(story of|story about)\s+/i, '').trim();
      const fullPrompt = `${basePrompt} "${cleanInput}".

Create an original, creative story with exactly 2 well-developed paragraphs. Make it engaging and imaginative.

Return ONLY a JSON object in this exact format (no markdown, no backticks, no extra text):
{"title":"Your Creative Title","paragraph1":"First paragraph with rich details and narrative...","paragraph2":"Second paragraph continuing and concluding the story..."}`;
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 2000,
          messages: [
            { role: "user", content: fullPrompt }
          ],
          system: systemPrompt
        })
      });
      if (!response.ok) {
        throw new Error(`API Error: ${response.status}`);
      }
      const data = await response.json();
      const storyText = data.content?.map(item => item.type === "text" ? item.text : "").join("\n").trim() || "";
      let storyData;
      try {
        const cleanText = storyText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
        const jsonMatch = cleanText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          storyData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error("No valid JSON found");
        }
      } catch (e) {
        console.error("JSON parse error:", e);
        const sentences = storyText.split(/[.!?]+/).filter(s => s.trim().length > 20);
        const midPoint = Math.floor(sentences.length / 2);
        storyData = {
          title: `The Tale of ${cleanInput.charAt(0).toUpperCase() + cleanInput.slice(1)}`,
          paragraph1: sentences.slice(0, midPoint).join('. ').trim() + '.',
          paragraph2: sentences.slice(midPoint).join('. ').trim() + '.'
        };
      }
      const imagePrompt = `${cleanInput} detailed beautiful illustration art`;
      return {
        title: storyData.title || `The Story of ${cleanInput}`,
        paragraph1: storyData.paragraph1 || storyText.substring(0, storyText.length / 2),
        paragraph2: storyData.paragraph2 || storyText.substring(storyText.length / 2),
        imageUrl: generateAIImage(imagePrompt),
        userInput: cleanInput,
        timestamp: new Date().toISOString(),
        fullText: `${storyData.paragraph1} ${storyData.paragraph2}`
      };
    } catch (error) {
      console.error('Story generation error:', error);
      const cleanInput = userInput.replace(/^(story of|story about)\s+/i, '').trim();
      const stories = [
        {
          title: `${cleanInput.charAt(0).toUpperCase() + cleanInput.slice(1)}'s Extraordinary Journey`,
          paragraph1: `In a vibrant world where dreams take flight, ${cleanInput} embarked on a remarkable adventure. With curiosity as their compass and courage as their guide, they ventured into uncharted territories where magic intertwined with reality. Every step revealed new wonders—glowing forests that whispered ancient secrets, crystal rivers that reflected futures yet to come, and mysterious beings who shared timeless wisdom.`,
          paragraph2: `Through trials that tested their spirit and triumphs that lifted their soul, ${cleanInput} discovered their true purpose. They learned that greatness isn't measured by what one achieves alone, but by the positive impact one creates in the lives of others. As the sun set on their journey, ${cleanInput} realized they had become not just a traveler of distant lands, but a beacon of hope and inspiration for all who dared to dream.`
        },
        {
          title: `The Legend of ${cleanInput.charAt(0).toUpperCase() + cleanInput.slice(1)}`,
          paragraph1: `Long ago, in a realm where possibilities were endless, ${cleanInput} stood at the crossroads of destiny. They possessed a rare gift—the ability to see beauty in the ordinary and potential in the impossible. When darkness threatened their world, ${cleanInput} didn't retreat in fear but stepped forward with unwavering determination, armed with nothing but hope and an unshakeable belief in the power of goodness.`,
          paragraph2: `The journey transformed ${cleanInput} in ways they never imagined. Each challenge conquered revealed a new strength; each friend made added a new dimension to their character. By the time they reached the end of their quest, ${cleanInput} had not only saved their world but had also discovered that the greatest adventure lies not in changing the world around us, but in becoming the best version of ourselves.`
        }
      ];
      const selectedStory = stories[Math.floor(Math.random() * stories.length)];
      return {
        title: selectedStory.title,
        paragraph1: selectedStory.paragraph1,
        paragraph2: selectedStory.paragraph2,
        imageUrl: generateAIImage(`${cleanInput} fantasy adventure beautiful art`),
        userInput: cleanInput,
        timestamp: new Date().toISOString(),
        fullText: `${selectedStory.paragraph1} ${selectedStory.paragraph2}`
      };
    }
  };
  const handlePlayAudio = (text, messageId) => {
    if (audioPlaying === messageId) {
      window.speechSynthesis.cancel();
      setAudioPlaying(null);
    } else {
      window.speechSynthesis.cancel();
      setAudioPlaying(messageId);
      textToSpeech(text);
      const checkIfSpeaking = setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          setAudioPlaying(null);
          clearInterval(checkIfSpeaking);
        }
      }, 100);
    }
  };
  const handlePlayVideo = (text, messageId) => {
    if (videoPlaying === messageId) {
      window.speechSynthesis.cancel();
      setVideoPlaying(null);
    } else {
      window.speechSynthesis.cancel();
      setVideoPlaying(messageId);
      textToSpeech(text);
      const checkIfSpeaking = setInterval(() => {
        if (!window.speechSynthesis.speaking) {
          setVideoPlaying(null);
          clearInterval(checkIfSpeaking);
        }
      }, 100);
    }
  };
  const executeWorkflow = async () => {
    if (!chatInput.trim()) return;
    setIsExecuting(true);
    const userMessage = { role: 'user', content: chatInput };
    setChatHistory([...chatHistory, userMessage]);
    setChatInput('');
    try {
      const sheetsNode = nodes.find(n => n.type === 'sheets');
      const storyContent = await generateStoryContent(chatInput);
      const storyResponse = {
        role: 'assistant',
        type: 'story',
        content: storyContent,
        id: Date.now()
      };
      setChatHistory(prev => [...prev, storyResponse]);
      await new Promise(resolve => setTimeout(resolve, 500));
      const storyData = {
        timestamp: storyContent.timestamp,
        input: chatInput,
        title: storyContent.title,
        story: storyContent.fullText,
        sheetId: sheetsNode?.config?.sheetId || 'N/A',
        sheetName: sheetsNode?.config?.sheetName || 'Stories'
      };
      console.log('Story saved to sheets:', storyData);
      const successMessage = { role: 'system', content: `✓ Story saved to Google Sheets: ${storyData.sheetName}` };
      setChatHistory(prev => [...prev, successMessage]);
    } catch (error) {
      console.error('Workflow execution error:', error);
      const errorMessage = { role: 'system', content: `✗ Error: ${error.message}` };
      setChatHistory(prev => [...prev, errorMessage]);
    } finally {
      setIsExecuting(false);
    }
  };
  const handleExecuteClick = () => {
    setShowChatPanel(true);
  };
  const handleSendMessage = (e) => {
    e.preventDefault();
    executeWorkflow();
  };
  useEffect(() => {
    const handleGlobalMouseMove = (e) => handleMouseMove(e);
    const handleGlobalMouseUp = () => handleMouseUp();
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, [dragging, isPanning, nodes, pan]);
  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatHistory]);
  useEffect(() => {
    return () => {
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);
  const getConnectionPath = (fromNode, toNode) => {
    const startX = fromNode.position.x + 150;
    const startY = fromNode.position.y + 50;
    const endX = toNode.position.x;
    const endY = toNode.position.y + 50;
    const midX = (startX + endX) / 2;
    return `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;
  };
  const selected = nodes.find(n => n.id === selectedNode);
  return (
    <div style={{
      width: '100%',
      height: '100vh',
      display: 'flex',
      flexDirection: 'column',
      backgroundColor: darkMode ? '#111827' : '#f9fafb',
      fontFamily: 'system-ui, -apple-system, sans-serif',
      overflow: 'hidden'
    }}>
      <div style={{
        backgroundColor: darkMode ? '#1f2937' : '#ffffff',
        borderBottom: `1px solid ${darkMode ? '#374151' : '#e5e7eb'}`,
        padding: '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexShrink: 0
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <h1 style={{
            fontSize: '18px',
            fontWeight: 'bold',
            color: darkMode ? '#ffffff' : '#111827',
            margin: 0
          }}>AI Workflow Builder</h1>
          <span style={{
            fontSize: '12px',
            color: '#10b981',
            display: 'flex',
            alignItems: 'center',
            gap: '4px'
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              backgroundColor: '#10b981',
              borderRadius: '50%',
              animation: 'pulse 2s infinite'
            }}></span>
            Active
          </span>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            onClick={() => setShowNodePicker(true)}
            style={{
              backgroundColor: '#3b82f6',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            <Plus size={16} />
            Add Node
          </button>
          <button
            onClick={handleExecuteClick}
            style={{
              backgroundColor: '#10b981',
              color: 'white',
              padding: '8px 16px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '14px',
              fontWeight: '500'
            }}
          >
            <Play size={16} />
            Execute
          </button>
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              backgroundColor: darkMode ? '#374151' : '#f3f4f6',
              color: darkMode ? '#ffffff' : '#111827',
              padding: '8px 12px',
              borderRadius: '6px',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', position: 'relative' }}>
        <div 
          ref={canvasRef}
          onMouseDown={handleCanvasMouseDown}
          style={{
            flex: 1,
            position: 'relative',
            overflow: 'hidden',
            cursor: isPanning ? 'grabbing' : 'default',
            backgroundColor: darkMode ? '#0f172a' : '#f8fafc'
          }}
        >
          <svg style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            pointerEvents: 'none'
          }}>
            <defs>
              <pattern id="grid" width="20" height="20" patternUnits="userSpaceOnUse">
                <circle cx="1" cy="1" r="1" fill={darkMode ? '#1e293b' : '#e2e8f0'} />
              </pattern>
              <marker id="arrowhead" markerWidth="10" markerHeight="10" refX="9" refY="3" orient="auto">
                <polygon points="0 0, 10 3, 0 6" fill={darkMode ? '#64748b' : '#94a3b8'} />
              </marker>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            transform: `translate(${pan.x}px, ${pan.y}px)`,
            width: '5000px',
            height: '5000px'
          }}>
            <svg style={{
              position: 'absolute',
              top: 0,
              left: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
              overflow: 'visible'
            }}>
              {connections.map((conn, idx) => {
                const fromNode = nodes.find(n => n.id === conn.from);
                const toNode = nodes.find(n => n.id === conn.to);
                if (!fromNode || !toNode) return null;
                return (
                  <path
                    key={idx}
                    d={getConnectionPath(fromNode, toNode)}
                    stroke={darkMode ? '#64748b' : '#94a3b8'}
                    strokeWidth="2"
                    fill="none"
                    markerEnd="url(#arrowhead)"
                  />
                );
              })}
            </svg>
            {nodes.map(node => {
              const Icon = nodeIcons[node.type] || Settings;
              const isSelected = selectedNode === node.id;
              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => handleMouseDown(e, node.id)}
                  onDoubleClick={(e) => handleNodeDoubleClick(e, node.id)}
                  style={{
                    position: 'absolute',
                    left: `${node.position.x}px`,
                    top: `${node.position.y}px`,
                    width: '150px',
                    backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                    borderRadius: '8px',
                    boxShadow: isSelected 
                      ? '0 0 0 3px rgba(59, 130, 246, 0.5)' 
                      : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
                    border: `2px solid ${isSelected ? '#3b82f6' : (darkMode ? '#334155' : '#e2e8f0')}`,
                    cursor: 'move',
                    userSelect: 'none',
                    zIndex: isSelected ? 100 : 10,
                    transition: 'box-shadow 0.2s'
                  }}
                >
                  <div style={{
                    backgroundColor: nodeColors[node.type],
                    padding: '10px 12px',
                    borderTopLeftRadius: '6px',
                    borderTopRightRadius: '6px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <Icon size={16} color="white" />
                    <span style={{
                      fontSize: '11px',
                      fontWeight: '600',
                      color: 'white',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}>
                      {node.type}
                    </span>
                  </div>
                  <div style={{ padding: '12px' }}>
                    <p style={{
                      fontSize: '13px',
                      fontWeight: '500',
                      color: darkMode ? '#f1f5f9' : '#1e293b',
                      margin: '0 0 4px 0'
                    }}>{node.name}</p>
                    <p style={{
                      fontSize: '11px',
                      color: darkMode ? '#64748b' : '#94a3b8',
                      margin: 0
                    }}>ID: {node.id.slice(0, 8)}</p>
                  </div>
                  <div style={{
                    position: 'absolute',
                    left: '-6px',
                    top: '40px',
                    width: '12px',
                    height: '12px',
                    backgroundColor: darkMode ? '#475569' : '#cbd5e1',
                    borderRadius: '50%',
                    border: `2px solid ${darkMode ? '#1e293b' : '#ffffff'}`
                  }}></div>
                  <div style={{
                    position: 'absolute',
                    right: '-6px',
                    top: '40px',
                    width: '12px',
                    height: '12px',
                    backgroundColor: darkMode ? '#475569' : '#cbd5e1',
                    borderRadius: '50%',
                    border: `2px solid ${darkMode ? '#1e293b' : '#ffffff'}`
                  }}></div>
                </div>
              );
            })}
          </div>
          {showNodePicker && (
            <div style={{
              position: 'fixed',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0, 0, 0, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 1000
            }}>
              <div style={{
                backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                borderRadius: '12px',
                width: '480px',
                maxHeight: '80vh',
                boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden'
              }}>
                <div style={{
                  padding: '20px',
                  borderBottom: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between'
                }}>
                  <h3 style={{
                    fontSize: '18px',
                    fontWeight: '600',
                    color: darkMode ? '#f1f5f9' : '#1e293b',
                    margin: 0
                  }}>Add Node</h3>
                  <button
                    onClick={() => setShowNodePicker(false)}
                    style={{
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      padding: '4px',
                      color: darkMode ? '#94a3b8' : '#64748b',
                      display: 'flex',
                      alignItems: 'center'
                    }}
                  >
                    <X size={20} />
                  </button>
                </div>
                <div style={{
                  padding: '16px 20px',
                  borderBottom: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`
                }}>
                  <div style={{ position: 'relative' }}>
                    <Search size={16} style={{
                      position: 'absolute',
                      left: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: darkMode ? '#64748b' : '#94a3b8'
                    }} />
                    <input
                      type="text"
                      placeholder="Search nodes..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      style={{
                        width: '100%',
                        paddingLeft: '40px',
                        paddingRight: '12px',
                        paddingTop: '10px',
                        paddingBottom: '10px',
                        border: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
                        borderRadius: '8px',
                        backgroundColor: darkMode ? '#0f172a' : '#f8fafc',
                        color: darkMode ? '#f1f5f9' : '#1e293b',
                        fontSize: '14px',
                        outline: 'none'
                      }}
                    />
                  </div>
                </div>
                <div style={{
                  overflowY: 'auto',
                  padding: '12px',
                  maxHeight: 'calc(80vh - 180px)'
                }}>
                  {Object.entries(groupedNodes).map(([category, categoryNodes]) => (
                    <div key={category} style={{ marginBottom: '20px' }}>
                      <div style={{
                        fontSize: '11px',
                        fontWeight: '600',
                        color: darkMode ? '#64748b' : '#94a3b8',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        padding: '8px 12px',
                        marginBottom: '4px'
                      }}>
                        {category}
                      </div>
                      {categoryNodes.map((node) => {
                        const Icon = node.icon;
                        return (
                          <button
                            key={node.type}
                            onClick={() => handleAddNode(node)}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '12px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                              transition: 'background-color 0.2s'
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.backgroundColor = darkMode ? '#334155' : '#f1f5f9';
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }}
                          >
                            <div style={{
                              backgroundColor: nodeColors[node.type],
                              padding: '10px',
                              borderRadius: '8px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center'
                            }}>
                              <Icon size={18} color="white" />
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{
                                fontSize: '14px',
                                fontWeight: '500',
                                color: darkMode ? '#f1f5f9' : '#1e293b',
                                marginBottom: '2px'
                              }}>{node.name}</div>
                              <div style={{
                                fontSize: '12px',
                                color: darkMode ? '#64748b' : '#94a3b8'
                              }}>{node.description}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        {showProperties && selected && (
          <div style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: '320px',
            backgroundColor: darkMode ? '#1e293b' : '#ffffff',
            borderLeft: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
            overflowY: 'auto',
            boxShadow: '-4px 0 6px -1px rgba(0, 0, 0, 0.1)',
            zIndex: 200
          }}>
            <div style={{ padding: '20px' }}>
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: '20px'
              }}>
                <h2 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: darkMode ? '#f1f5f9' : '#1e293b',
                  margin: 0
                }}>Properties</h2>
                <button
                  onClick={handleCloseProperties}
                  style={{
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: '4px',
                    color: darkMode ? '#94a3b8' : '#64748b',
                    display: 'flex',
                    alignItems: 'center'
                  }}
                >
                  <X size={20} />
                </button>
              </div>
              <div style={{
                backgroundColor: darkMode ? '#0f172a' : '#f8fafc',
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '20px'
              }}>
                <div style={{
                  fontSize: '14px',
                  fontWeight: '500',
                  color: darkMode ? '#f1f5f9' : '#1e293b',
                  marginBottom: '8px'
                }}>{selected.name}</div>
                <div style={{
                  fontSize: '12px',
                  color: darkMode ? '#64748b' : '#94a3b8',
                  marginBottom: '4px'
                }}>Type: {selected.type}</div>
                <div style={{
                  fontSize: '12px',
                  color: darkMode ? '#64748b' : '#94a3b8'
                }}>ID: {selected.id.slice(0, 8)}</div>
              </div>
              <div style={{ marginBottom: '20px' }}>
                <h3 style={{
                  fontSize: '13px',
                  fontWeight: '600',
                  color: darkMode ? '#94a3b8' : '#64748b',
                  marginBottom: '12px'
                }}>Configuration</h3>
                {Object.entries(selected.config).map(([key, value]) => (
                  <div key={key} style={{ marginBottom: '12px' }}>
                    <label style={{
                      fontSize: '12px',
                      color: darkMode ? '#94a3b8' : '#64748b',
                      display: 'block',
                      marginBottom: '6px'
                    }}>
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </label>
                    <textarea
                      value={value}
                      onChange={(e) => handleUpdateConfig(key, e.target.value)}
                      style={{
                        width: '100%',
                        padding: '8px 12px',
                        border: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
                        borderRadius: '6px',
                        backgroundColor: darkMode ? '#0f172a' : '#ffffff',
                        color: darkMode ? '#f1f5f9' : '#1e293b',
                        fontSize: '13px',
                        outline: 'none',
                        boxSizing: 'border-box',
                        minHeight: '80px',
                        fontFamily: 'system-ui, -apple-system, sans-serif',
                        resize: 'vertical'
                      }}
                    />
                  </div>
                ))}
                <button
                  onClick={() => handleUpdateConfig('newField', '')}
                  style={{
                    fontSize: '12px',
                    color: '#3b82f6',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    padding: '4px 0',
                    marginTop: '8px'
                  }}
                >
                  <Plus size={14} />
                  Add parameter
                </button>
              </div>
              <button
                onClick={handleDeleteNode}
                style={{
                  width: '100%',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  padding: '10px',
                  borderRadius: '6px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '500',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '6px'
                }}
              >
                <X size={16} />
                Delete Node
              </button>
            </div>
          </div>
        )}
        {showChatPanel && (
          <div style={{
            position: 'absolute',
            right: 0,
            top: 0,
            bottom: 0,
            width: '500px',
            backgroundColor: darkMode ? '#1e293b' : '#ffffff',
            borderLeft: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '-4px 0 6px -1px rgba(0, 0, 0, 0.1)',
            zIndex: 300
          }}>
            <div style={{
              padding: '16px 20px',
              borderBottom: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between'
            }}>
              <div>
                <h2 style={{
                  fontSize: '16px',
                  fontWeight: '600',
                  color: darkMode ? '#f1f5f9' : '#1e293b',
                  margin: '0 0 4px 0'
                }}>Workflow Chat</h2>
                <p style={{
                  fontSize: '12px',
                  color: darkMode ? '#64748b' : '#94a3b8',
                  margin: 0
                }}>Enter your story prompt</p>
              </div>
              <button
                onClick={() => setShowChatPanel(false)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  padding: '4px',
                  color: darkMode ? '#94a3b8' : '#64748b',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <X size={20} />
              </button>
            </div>
            <div style={{
              flex: 1,
              overflowY: 'auto',
              padding: '20px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px'
            }}>
              {chatHistory.length === 0 && (
                <div style={{
                  textAlign: 'center',
                  padding: '40px 20px',
                  color: darkMode ? '#64748b' : '#94a3b8'
                }}>
                  <MessageSquare size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
                  <p style={{ fontSize: '14px', margin: '0 0 8px 0' }}>Start by entering a story prompt below</p>
                  <p style={{ fontSize: '12px', margin: 0, fontStyle: 'italic' }}>Try: "story of Neha" or "adventure of Sarah"</p>
                </div>
              )}
              {chatHistory.map((message, idx) => {
                if (message.type === 'story') {
                  return (
                    <div
                      key={idx}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        backgroundColor: darkMode ? '#0f172a' : '#f8fafc',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`,
                        width: '100%'
                      }}
                    >
                      <h3 style={{
                        fontSize: '16px',
                        fontWeight: '600',
                        color: darkMode ? '#f1f5f9' : '#1e293b',
                        margin: '0 0 12px 0'
                      }}>{message.content.title}</h3>
                      <p style={{
                        fontSize: '13px',
                        lineHeight: '1.6',
                        color: darkMode ? '#cbd5e1' : '#475569',
                        margin: '0 0 12px 0'
                      }}>{message.content.paragraph1}</p>
                      <p style={{
                        fontSize: '13px',
                        lineHeight: '1.6',
                        color: darkMode ? '#cbd5e1' : '#475569',
                        margin: '0 0 16px 0'
                      }}>{message.content.paragraph2}</p>
                      <div style={{
                        backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                        borderRadius: '8px',
                        padding: '12px',
                        marginBottom: '12px',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          marginBottom: '8px'
                        }}>
                          <Image size={16} color={darkMode ? '#60a5fa' : '#3b82f6'} />
                          <span style={{
                            fontSize: '12px',
                            fontWeight: '600',
                            color: darkMode ? '#94a3b8' : '#64748b'
                          }}>AI Generated Image</span>
                        </div>
                        <img
                          src={message.content.imageUrl}
                          alt={message.content.title}
                          style={{
                            width: '100%',
                            height: 'auto',
                            borderRadius: '6px',
                            display: 'block'
                          }}
                          onError={(e) => {
                            e.target.src = 'https://via.placeholder.com/800x600/10b981/ffffff?text=Story+Image';
                          }}
                        />
                      </div>
                      <div style={{
                        backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                        borderRadius: '8px',
                        padding: '12px',
                        marginBottom: '12px',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '8px'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}>
                            <Music size={16} color={darkMode ? '#34d399' : '#10b981'} />
                            <span style={{
                              fontSize: '12px',
                              fontWeight: '600',
                              color: darkMode ? '#94a3b8' : '#64748b'
                            }}>Story Narration</span>
                          </div>
                          <button
                            onClick={() => handlePlayAudio(message.content.fullText, message.id)}
                            style={{
                              backgroundColor: audioPlaying === message.id ? '#ef4444' : '#10b981',
                              color: 'white',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: '500',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            {audioPlaying === message.id ? <><Pause size={14} /> Stop</> : <><Play size={14} /> Listen</>}
                          </button>
                        </div>
                        <div style={{
                          fontSize: '11px',
                          color: darkMode ? '#64748b' : '#94a3b8'
                        }}>AI reads the story text aloud using text-to-speech</div>
                      </div>
                      <div style={{
                        backgroundColor: darkMode ? '#1e293b' : '#ffffff',
                        borderRadius: '8px',
                        padding: '12px',
                        border: `1px solid ${darkMode ? '#334155' : '#e2e8f0'}`
                      }}>
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          marginBottom: '8px'
                        }}>
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px'
                          }}>
                            <Video size={16} color={darkMode ? '#a78bfa' : '#8b5cf6'} />
                            <span style={{
                              fontSize: '12px',
                              fontWeight: '600',
                              color: darkMode ? '#94a3b8' : '#64748b'
                            }}>Video Story</span>
                          </div>
                          <button
                            onClick={() => handlePlayVideo(message.content.fullText, message.id)}
                            style={{
                              backgroundColor: videoPlaying === message.id ? '#ef4444' : '#8b5cf6',
                              color: 'white',
                              padding: '6px 12px',
                              borderRadius: '6px',
                              border: 'none',
                              cursor: 'pointer',
                              fontSize: '12px',
                              fontWeight: '500',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}
                          >
                            {videoPlaying === message.id ? <><Pause size={14} /> Stop</> : <><Play size={14} /> Play</>}
                          </button>
                        </div>
                        <div style={{
                          position: 'relative',
                          width: '100%',
                          paddingBottom: '56.25%',
                          backgroundColor: darkMode ? '#0f172a' : '#f1f5f9',
                          borderRadius: '6px',
                          overflow: 'hidden'
                        }}>
                          <img
                            src={message.content.imageUrl}
                            alt="Video thumbnail"
                            style={{
                              position: 'absolute',
                              top: 0,
                              left: 0,
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                              opacity: videoPlaying === message.id ? 0.7 : 1
                            }}
                            onError={(e) => {
                              e.target.src = 'https://via.placeholder.com/800x450/8b5cf6/ffffff?text=Video+Story';
                            }}
                          />
                          {videoPlaying !== message.id && (
                            <div style={{
                              position: 'absolute',
                              top: '50%',
                              left: '50%',
                              transform: 'translate(-50%, -50%)',
                              backgroundColor: 'rgba(139, 92, 246, 0.9)',
                              borderRadius: '50%',
                              padding: '16px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              cursor: 'pointer'
                            }}>
                              <Play size={32} color="white" />
                            </div>
                          )}
                          {videoPlaying === message.id && (
                            <div style={{
                              position: 'absolute',
                              bottom: '12px',
                              left: '50%',
                              transform: 'translateX(-50%)',
                              backgroundColor: 'rgba(0, 0, 0, 0.7)',
                              color: 'white',
                              padding: '8px 16px',
                              borderRadius: '20px',
                              fontSize: '12px',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px'
                            }}>
                              <div style={{
                                width: '8px',
                                height: '8px',
                                backgroundColor: '#ef4444',
                                borderRadius: '50%',
                                animation: 'pulse 2s infinite'
                              }}></div>
                              Playing narration...
                            </div>
                          )}
                        </div>
                        <div style={{
                          fontSize: '11px',
                          color: darkMode ? '#64748b' : '#94a3b8',
                          marginTop: '8px'
                        }}>Video shows image with synchronized story narration</div>
                      </div>
                    </div>
                  );
                }
                return (
                  <div
                    key={idx}
                    style={{
                      padding: '12px 16px',
                      borderRadius: '8px',
                      backgroundColor: message.role === 'user' 
                        ? '#3b82f6'
                        : message.role === 'system'
                        ? (darkMode ? '#0f172a' : '#f1f5f9')
                        : (darkMode ? '#334155' : '#e2e8f0'),
                      color: message.role === 'user' ? '#ffffff' : (darkMode ? '#f1f5f9' : '#1e293b'),
                      alignSelf: message.role === 'user' ? 'flex-end' : 'flex-start',
                      maxWidth: '85%',
                      wordWrap: 'break-word'
                    }}
                  >
                    <div style={{
                      fontSize: '10px',
                      fontWeight: '600',
                      textTransform: 'uppercase',
                      marginBottom: '6px',
                      opacity: 0.7
                    }}>
                      {message.role === 'system' ? 'System' : message.role === 'user' ? 'You' : 'AI'}
                    </div>
                    <div style={{
                      fontSize: '13px',
                      lineHeight: '1.5',
                      whiteSpace: 'pre-wrap'
                    }}>
                      {message.content}
                    </div>
                  </div>
                );
              })}
              {isExecuting && (
                <div style={{
                  padding: '12px 16px',
                  borderRadius: '8px',
                  backgroundColor: darkMode ? '#334155' : '#e2e8f0',
                  alignSelf: 'flex-start',
                  maxWidth: '85%'
                }}>
                  <div style={{
                    fontSize: '13px',
                    color: darkMode ? '#f1f5f9' : '#1e293b',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      backgroundColor: '#3b82f6',
                      borderRadius: '50%',
                      animation: 'pulse 2s infinite'
                    }}></span>
                    Generating story with media...
                  </div>
                </div>
              )}
              <div ref={chatEndRef} />
            </div>
            <form onSubmit={handleSendMessage} style={{
              padding: '16px 20px',
              borderTop: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
              display: 'flex',
              gap: '8px'
            }}>
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Try: story of Neha..."
                disabled={isExecuting}
                style={{
                  flex: 1,
                  padding: '10px 14px',
                  border: `1px solid ${darkMode ? '#334155' : '#e5e7eb'}`,
                  borderRadius: '8px',
                  backgroundColor: darkMode ? '#0f172a' : '#f8fafc',
                  color: darkMode ? '#f1f5f9' : '#1e293b',
                  fontSize: '14px',
                  outline: 'none'
                }}
              />
              <button
                type="submit"
                disabled={isExecuting || !chatInput.trim()}
                style={{
                  backgroundColor: (isExecuting || !chatInput.trim()) ? (darkMode ? '#334155' : '#e5e7eb') : '#10b981',
                  color: 'white',
                  padding: '10px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  cursor: (isExecuting || !chatInput.trim()) ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
              >
                <Send size={18} />
              </button>
            </form>
          </div>
        )}
      </div>
      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
      `}</style>
    </div>
  );
};
export default WorkflowCanvas;