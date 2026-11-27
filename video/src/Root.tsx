import React from 'react';
import { Composition } from 'remotion';
import { FourEMPromo } from './FourEMPromo';
import { FPS, TOTAL } from './timeline';

export const RemotionRoot: React.FC = () => (
  <Composition id="FourEMPromo" component={FourEMPromo} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} />
);
