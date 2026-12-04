/** Sprite real do artefato (o mesmo desenho do jogo), ampliado sem borrar — para o museu. */
import { useEffect, useRef } from 'react';
import { drawArtifact } from '../game/pipelines/eraTextures';
import { ARTIFACT_TEXTURE_SIZE, type ArtifactId } from '../core/types';

export function ArtifactSprite({ id, size = 40, className }: { id: ArtifactId; size?: number; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current?.getContext('2d');
    if (!c) return;
    // Desenha em resolução 4× e deixa o CSS reduzir: nítido em telas de alta densidade.
    const scale = 4;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, ARTIFACT_TEXTURE_SIZE * scale, ARTIFACT_TEXTURE_SIZE * scale);
    c.scale(scale, scale);
    drawArtifact(c, id, ARTIFACT_TEXTURE_SIZE);
  }, [id]);
  return (
    <canvas
      ref={ref}
      width={ARTIFACT_TEXTURE_SIZE * 4}
      height={ARTIFACT_TEXTURE_SIZE * 4}
      className={className}
      style={{ width: size, height: size }}
      aria-hidden="true"
    />
  );
}
