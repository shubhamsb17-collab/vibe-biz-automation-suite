import React from 'react';

export enum PostStatus {
  DRAFT = 'Draft',
  SCHEDULED = 'Scheduled',
  PUBLISHED = 'Published',
}

export enum PostTone {
  PROFESSIONAL = 'Professional',
  CONVERSATIONAL = 'Conversational',
  STORYTELLING = 'Storytelling',
  CONTROVERSIAL = 'Controversial/Debate',
  EDUCATIONAL = 'Educational',
}

export enum PostFormat {
  SHORT = 'Short Update',
  LONG = 'Long Form/Article',
  LISTICLE = 'Listicle',
  POLL = 'Poll Intro',
}

export interface Post {
  id: string;
  content: string;
  topic: string;
  tone: PostTone;
  status: PostStatus;
  scheduledDate?: string; // ISO Date string
  metrics?: {
    impressions: number;
    likes: number;
    comments: number;
    shares: number;
  };
}

export interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<any>;
}

export interface ChartDataPoint {
  name: string;
  value: number;
  value2?: number;
}

// --- Idea Hub Types ---

export interface IdeaExpansion {
  summary: string;
  angles: string[];
  analogies: string[];
  visualConcepts: string[];
}

export interface IdeaSession {
  id: string;
  rawText: string;
  timestamp: string;
  expansion?: IdeaExpansion;
}

// --- Visualizer / Napkin Types ---

export type DiagramStyle = 'sketch' | 'professional';
export type DiagramTheme = 'blue' | 'purple' | 'colorful' | 'monochrome';

export interface VisualState {
  code: string;
  style: DiagramStyle;
  theme: DiagramTheme;
  type: 'flowchart' | 'mindmap' | 'timeline' | 'graph';
}