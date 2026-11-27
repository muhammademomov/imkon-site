import React from 'react';
import { Composition } from 'remotion';
import { FourEMIntro, TOTAL } from './FourEMIntro';

export const RemotionRoot: React.FC = () => (
  <Composition
    id="FourEMIntro"
    component={FourEMIntro}
    durationInFrames={TOTAL}
    fps={30}
    width={1080}
    height={1920}
  />
);
