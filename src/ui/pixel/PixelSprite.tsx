type Props = {
  pixels: string[]
  palette: Record<string, string>
  scale?: number
  className?: string
  title?: string
}

export function PixelSprite({ pixels, palette, scale = 4, className, title }: Props) {
  const height = pixels.length
  const width = pixels[0]?.length ?? 0
  return (
    <svg
      className={`pixel-sprite ${className ?? ''}`}
      width={width * scale}
      height={height * scale}
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title ? <title>{title}</title> : null}
      {pixels.flatMap((row, y) =>
        [...row].map((cell, x) => {
          const fill = palette[cell]
          if (!fill) return null
          return <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={fill} />
        }),
      )}
    </svg>
  )
}
