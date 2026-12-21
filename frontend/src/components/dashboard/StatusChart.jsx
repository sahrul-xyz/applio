import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { motion, useAnimationFrame, useReducedMotion } from 'motion/react'

const STATUS_STYLES = {
  Wishlist: {
    top: ['#b18bff', '#8867df'],
    topVector: ['0', '0', '1', '1'],
    side: ['#684ab8', '#47318c'],
  },
  Applied: {
    top: ['#8bc4ff', '#5798e8'],
    topVector: ['0', '0', '1', '1'],
    side: ['#3978c4', '#24558f'],
  },
  Interview: {
    top: ['#ffe36a', '#ffc52e'],
    topVector: ['0.1', '0', '0.9', '1'],
    side: ['#c58a08', '#986006'],
  },
  Offered: {
    top: ['#54d583', '#25a85f'],
    topVector: ['0', '0', '1', '1'],
    side: ['#16834a', '#075a35'],
  },
  Rejected: {
    top: ['#ff8798', '#f15e75'],
    topVector: ['0', '0', '1', '1'],
    side: ['#c84d66', '#8e3450'],
  },
}

const FALLBACK_STYLES = [
  STATUS_STYLES.Applied,
  STATUS_STYLES.Interview,
  STATUS_STYLES.Offered,
  STATUS_STYLES.Rejected,
  STATUS_STYLES.Wishlist,
]

const STATUS_ORDER = ['Offered', 'Interview', 'Applied', 'Wishlist', 'Rejected']

const VIEWBOX_X = 0
const VIEWBOX_Y = 40
const VIEWBOX_W = 1444
const VIEWBOX_H = 1000
const CENTER_X = 700
const CENTER_Y = 482
const RADIUS_X = 575
const RADIUS_Y = 362
const DEPTH = 118
const EXPLODE = 46.6
const START_ANGLE = -87
const LABEL_RADIUS = 0.57
const ROTATION_DEG_PER_SEC = 16
const FLOAT_CYCLE_MS = 3800
const FLOAT_AMPLITUDE = 18

function ellipsePoint(angleDeg, cx = CENTER_X, cy = CENTER_Y) {
  const angle = (angleDeg * Math.PI) / 180
  return [cx + RADIUS_X * Math.cos(angle), cy + RADIUS_Y * Math.sin(angle)]
}

function slicePath(startAngle, sweep, cx, cy) {
  if (sweep >= 359.99) {
    const top = cy - RADIUS_Y
    const bottom = cy + RADIUS_Y
    return `M ${cx} ${top} A ${RADIUS_X} ${RADIUS_Y} 0 1 1 ${cx} ${bottom} A ${RADIUS_X} ${RADIUS_Y} 0 1 1 ${cx} ${top} Z`
  }

  const [startX, startY] = ellipsePoint(startAngle, cx, cy)
  const [endX, endY] = ellipsePoint(startAngle + sweep, cx, cy)
  const largeArc = sweep > 180 ? 1 : 0

  return `M ${cx} ${cy} L ${startX.toFixed(2)} ${startY.toFixed(2)} A ${RADIUS_X} ${RADIUS_Y} 0 ${largeArc} 1 ${endX.toFixed(2)} ${endY.toFixed(2)} Z`
}

function sidePath(startAngle, sweep, cx, cy) {
  if (sweep >= 359.99) {
    const [startX, startY] = ellipsePoint(0, cx, cy)
    const [endX, endY] = ellipsePoint(180, cx, cy)
    return `M ${startX.toFixed(2)} ${startY.toFixed(2)} A ${RADIUS_X} ${RADIUS_Y} 0 0 1 ${endX.toFixed(2)} ${endY.toFixed(2)} L ${endX.toFixed(2)} ${(endY + DEPTH).toFixed(2)} A ${RADIUS_X} ${RADIUS_Y} 0 0 0 ${startX.toFixed(2)} ${(startY + DEPTH).toFixed(2)} Z`
  }

  const [startX, startY] = ellipsePoint(startAngle, cx, cy)
  const [endX, endY] = ellipsePoint(startAngle + sweep, cx, cy)
  const largeArc = sweep > 180 ? 1 : 0

  return `M ${startX.toFixed(2)} ${startY.toFixed(2)} A ${RADIUS_X} ${RADIUS_Y} 0 ${largeArc} 1 ${endX.toFixed(2)} ${endY.toFixed(2)} L ${endX.toFixed(2)} ${(endY + DEPTH).toFixed(2)} A ${RADIUS_X} ${RADIUS_Y} 0 ${largeArc} 0 ${startX.toFixed(2)} ${(startY + DEPTH).toFixed(2)} Z`
}

function radialSidePath(angleDeg, cx, cy) {
  const [x, y] = ellipsePoint(angleDeg, cx, cy)
  return `M ${cx} ${cy} L ${x.toFixed(2)} ${y.toFixed(2)} L ${x.toFixed(2)} ${(y + DEPTH).toFixed(2)} L ${cx} ${(cy + DEPTH).toFixed(2)} Z`
}

function computePieLayout(rawSegments, largestIndex, angleOffset) {
  const segments = rawSegments.map((segment, index) => {
    const startAngle = segment.baseStartAngle + angleOffset
    const exploded = rawSegments.length > 1 && index === largestIndex
    const middle = startAngle + segment.sweep / 2
    const angle = (middle * Math.PI) / 180
    const offsetX = exploded ? Math.cos(angle) * EXPLODE : 0
    const offsetY = exploded ? Math.sin(angle) * EXPLODE : 0

    return {
      ...segment,
      startAngle,
      exploded,
      middle,
      offsetX,
      offsetY,
      cx: CENTER_X + offsetX,
      cy: CENTER_Y + offsetY,
    }
  })

  const exposedFaces = []
  if (rawSegments.length > 1) {
    const exploded = segments[largestIndex]
    const previous = segments[(largestIndex - 1 + segments.length) % segments.length]
    const next = segments[(largestIndex + 1) % segments.length]
    const endAngle = exploded.startAngle + exploded.sweep

    if (Math.cos((exploded.startAngle * Math.PI) / 180) >= 0) {
      exposedFaces.push({ owner: previous, angle: exploded.startAngle, side: 'previous-end' })
    } else {
      exposedFaces.push({ owner: exploded, angle: exploded.startAngle, side: 'exploded-start' })
    }

    if (Math.cos((endAngle * Math.PI) / 180) >= 0) {
      exposedFaces.push({ owner: exploded, angle: endAngle, side: 'exploded-end' })
    } else {
      exposedFaces.push({ owner: next, angle: endAngle, side: 'next-start' })
    }
  }

  return { segments, exposedFaces }
}

function getLabelPosition(segment, count) {
  const single = count === 1
  const angle = (segment.middle * Math.PI) / 180
  return {
    x: single ? segment.cx : segment.cx + RADIUS_X * LABEL_RADIUS * Math.cos(angle),
    y: single ? segment.cy : segment.cy + RADIUS_Y * LABEL_RADIUS * Math.sin(angle),
  }
}

export default function StatusChart({ total, distribution = [] }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '')
  const shadowId = `pie-shadow-${uid}`
  const safeTotal = Number(total) || 0
  const reduce = useReducedMotion()

  const stageRef = useRef(null)
  const [boxSize, setBoxSize] = useState({ width: 0, height: 0 })
  const boxSizeRef = useRef(boxSize)

  useEffect(() => {
    const el = stageRef.current
    if (!el) return

    const update = () => {
      const next = { width: el.clientWidth, height: el.clientHeight }
      boxSizeRef.current = next
      setBoxSize(next)
    }

    update()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const { rawSegments, largestIndex } = useMemo(() => {
    const ordered = [...distribution].sort((a, b) => {
      const first = STATUS_ORDER.indexOf(a.status)
      const second = STATUS_ORDER.indexOf(b.status)
      return (first === -1 ? STATUS_ORDER.length : first) - (second === -1 ? STATUS_ORDER.length : second)
    })

    const built = ordered
      .map((item, index) => {
        const count = Number(item.count) || 0
        const fraction = safeTotal > 0 ? count / safeTotal : 0
        const sweep = fraction * 360
        const baseStartAngle =
          START_ANGLE +
          ordered.slice(0, index).reduce(
            (sum, previous) =>
              sum + ((Number(previous.count) || 0) / (safeTotal || 1)) * 360,
            0,
          )
        const percentage = Math.round(fraction * 100)
        const style = STATUS_STYLES[item.status] ?? FALLBACK_STYLES[index % FALLBACK_STYLES.length]

        return {
          ...item,
          count,
          sweep,
          baseStartAngle,
          percentage,
          style,
          topId: `top-${uid}-${index}`,
          sideId: `side-${uid}-${index}`,
        }
      })
      .filter((segment) => segment.count > 0)

    const largest = built.reduce(
      (best, segment, index) => (segment.count > (built[best]?.count ?? 0) ? index : best),
      -1,
    )

    return { rawSegments: built, largestIndex: largest }
  }, [distribution, safeTotal, uid])

  const initialLayout = useMemo(
    () => computePieLayout(rawSegments, largestIndex, 0),
    [rawSegments, largestIndex],
  )

  const segments = initialLayout.segments
  const exposedFaces = initialLayout.exposedFaces
  const nonExplodedSegments = segments.filter((segment) => !segment.exploded)
  const explodedSegment = segments.find((segment) => segment.exploded)
  const explodedInFront = !explodedSegment || Math.sin((explodedSegment.middle * Math.PI) / 180) >= 0

  const shadowRef = useRef(null)
  const pieFloatRef = useRef(null)
  const pieLayerRef = useRef(null)
  const nonExplodedGroupRef = useRef(null)
  const nonExplodedFacesRef = useRef(null)
  const explodedGroupRef = useRef(null)
  const explodedFacesRef = useRef(null)
  const sideRefs = useRef({})
  const topRefs = useRef({})
  const labelRefs = useRef({})
  const faceRefs = useRef([])
  const angleOffsetRef = useRef(0)
  const floatElapsedRef = useRef(0)
  const hoveredRef = useRef(false)
  const speedRef = useRef(1)
  const prevInFrontRef = useRef(explodedInFront)
  const prevFaceOwnersRef = useRef(exposedFaces.map((face) => face.owner.exploded))

  useEffect(() => {
    angleOffsetRef.current = 0
    floatElapsedRef.current = 0
    prevInFrontRef.current = explodedInFront
    prevFaceOwnersRef.current = exposedFaces.map((face) => face.owner.exploded)
  }, [rawSegments, explodedInFront, exposedFaces])

  useAnimationFrame((_, delta) => {
    if (reduce || rawSegments.length === 0) return

    const clampedDelta = Math.min(delta, 50)
    const targetSpeed = hoveredRef.current ? 0.28 : 1
    speedRef.current += (targetSpeed - speedRef.current) * 0.1
    angleOffsetRef.current =
      (angleOffsetRef.current + (clampedDelta / 1000) * ROTATION_DEG_PER_SEC * speedRef.current) %
      360
    floatElapsedRef.current = (floatElapsedRef.current + clampedDelta) % FLOAT_CYCLE_MS

    const floatProgress =
      (1 - Math.cos((floatElapsedRef.current / FLOAT_CYCLE_MS) * Math.PI * 2)) / 2
    const floatY = -FLOAT_AMPLITUDE * floatProgress

    if (pieFloatRef.current) {
      pieFloatRef.current.setAttribute('transform', `translate(0, ${floatY.toFixed(3)})`)
    }

    if (shadowRef.current) {
      const shadowScale = 1 - 0.08 * floatProgress
      const shadowOpacity = 0.24 - 0.09 * floatProgress
      shadowRef.current.setAttribute('rx', (610 * shadowScale).toFixed(2))
      shadowRef.current.setAttribute('ry', (155 * shadowScale).toFixed(2))
      shadowRef.current.setAttribute('opacity', shadowOpacity.toFixed(3))
    }

    const { segments: nextSegments, exposedFaces: nextFaces } = computePieLayout(
      rawSegments,
      largestIndex,
      angleOffsetRef.current,
    )

    const nextExploded = nextSegments.find((segment) => segment.exploded)
    const nextInFront = !nextExploded || Math.sin((nextExploded.middle * Math.PI) / 180) >= 0

    if (
      nextInFront !== prevInFrontRef.current &&
      pieLayerRef.current &&
      nonExplodedGroupRef.current &&
      explodedGroupRef.current
    ) {
      if (nextInFront) {
        pieLayerRef.current.appendChild(explodedGroupRef.current)
      } else {
        pieLayerRef.current.appendChild(nonExplodedGroupRef.current)
      }
      prevInFrontRef.current = nextInFront
    }

    nextFaces.forEach((face, idx) => {
      const node = faceRefs.current[idx]
      if (!node) return
      node.setAttribute('d', radialSidePath(face.angle, face.owner.cx, face.owner.cy))
      node.setAttribute('fill', `url(#${face.owner.sideId})`)

      if (prevFaceOwnersRef.current[idx] !== face.owner.exploded) {
        const targetGroup = face.owner.exploded
          ? explodedFacesRef.current
          : nonExplodedFacesRef.current
        if (targetGroup) targetGroup.appendChild(node)
        prevFaceOwnersRef.current[idx] = face.owner.exploded
      }
    })

    const { width, height } = boxSizeRef.current

    for (const segment of nextSegments) {
      const sideNode = sideRefs.current[segment.status]
      if (sideNode) {
        sideNode.setAttribute('d', sidePath(segment.startAngle, segment.sweep, segment.cx, segment.cy))
      }

      const topNode = topRefs.current[segment.status]
      if (topNode) {
        topNode.setAttribute('d', slicePath(segment.startAngle, segment.sweep, segment.cx, segment.cy))
      }

      const labelNode = labelRefs.current[segment.status]
      if (labelNode && width > 0 && height > 0) {
        const { x, y } = getLabelPosition(segment, nextSegments.length)
        const px = ((x - VIEWBOX_X) / VIEWBOX_W) * width
        const py = ((y + floatY - VIEWBOX_Y) / VIEWBOX_H) * height
        labelNode.style.transform = `translate3d(${px.toFixed(3)}px, ${py.toFixed(3)}px, 0)`
      }
    }
  })

  const description = distribution
    .map((item) => `${item.status} ${item.count}`)
    .join(', ')

  const nonExplodedFaces = exposedFaces
    .map((face, idx) => ({ ...face, idx }))
    .filter((face) => !face.owner.exploded)

  const explodedFaces = exposedFaces
    .map((face, idx) => ({ ...face, idx }))
    .filter((face) => face.owner.exploded)

  const renderNonExplodedGroup = () => (
    <g ref={nonExplodedGroupRef}>
      <g ref={nonExplodedFacesRef} aria-hidden="true">
        {nonExplodedFaces.map((face) => (
          <path
            key={`face-${face.idx}`}
            ref={(el) => {
              faceRefs.current[face.idx] = el
            }}
            d={radialSidePath(face.angle, face.owner.cx, face.owner.cy)}
            fill={`url(#${face.owner.sideId})`}
          />
        ))}
      </g>
      <g aria-hidden="true">
        {nonExplodedSegments.map((segment) => (
          <path
            key={`${segment.status}-side`}
            ref={(el) => {
              sideRefs.current[segment.status] = el
            }}
            d={sidePath(segment.startAngle, segment.sweep, segment.cx, segment.cy)}
            fill={`url(#${segment.sideId})`}
          />
        ))}
      </g>
      {nonExplodedSegments.map((segment) => (
        <path
          key={segment.status}
          ref={(el) => {
            topRefs.current[segment.status] = el
          }}
          d={slicePath(segment.startAngle, segment.sweep, segment.cx, segment.cy)}
          fill={`url(#${segment.topId})`}
          stroke="#ffffff"
          strokeOpacity=".34"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      ))}
    </g>
  )

  const renderExplodedGroup = () =>
    explodedSegment ? (
      <g ref={explodedGroupRef}>
        <g ref={explodedFacesRef} aria-hidden="true">
          {explodedFaces.map((face) => (
            <path
              key={`face-${face.idx}`}
              ref={(el) => {
                faceRefs.current[face.idx] = el
              }}
              d={radialSidePath(face.angle, face.owner.cx, face.owner.cy)}
              fill={`url(#${face.owner.sideId})`}
            />
          ))}
        </g>
        <path
          ref={(el) => {
            sideRefs.current[explodedSegment.status] = el
          }}
          aria-hidden="true"
          d={sidePath(
            explodedSegment.startAngle,
            explodedSegment.sweep,
            explodedSegment.cx,
            explodedSegment.cy,
          )}
          fill={`url(#${explodedSegment.sideId})`}
        />
        <path
          ref={(el) => {
            topRefs.current[explodedSegment.status] = el
          }}
          d={slicePath(
            explodedSegment.startAngle,
            explodedSegment.sweep,
            explodedSegment.cx,
            explodedSegment.cy,
          )}
          fill={`url(#${explodedSegment.topId})`}
          stroke="#ffffff"
          strokeOpacity=".34"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      </g>
    ) : null

  const labelFontSize = boxSize.width > 0 ? (76 / VIEWBOX_W) * boxSize.width : 20.5

  useLayoutEffect(() => {
    if (boxSize.width <= 0 || boxSize.height <= 0) return
    const floatProgress =
      (1 - Math.cos((floatElapsedRef.current / FLOAT_CYCLE_MS) * Math.PI * 2)) / 2
    const floatY = -FLOAT_AMPLITUDE * floatProgress
    const { segments: currentSegments } = computePieLayout(
      rawSegments,
      largestIndex,
      angleOffsetRef.current,
    )

    for (const segment of currentSegments) {
      const labelNode = labelRefs.current[segment.status]
      if (!labelNode) continue
      const { x, y } = getLabelPosition(segment, currentSegments.length)
      const px = ((x - VIEWBOX_X) / VIEWBOX_W) * boxSize.width
      const py = ((y + floatY - VIEWBOX_Y) / VIEWBOX_H) * boxSize.height
      labelNode.style.transform = `translate3d(${px.toFixed(3)}px, ${py.toFixed(3)}px, 0)`
    }
  }, [boxSize, rawSegments, largestIndex])

  return (
    <motion.div
      initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      onMouseEnter={() => {
        hoveredRef.current = true
      }}
      onMouseLeave={() => {
        hoveredRef.current = false
      }}
      className="mx-auto w-full max-w-[300px] sm:max-w-[390px] 2xl:max-w-[440px]"
    >
      <div ref={stageRef} className="relative w-full">
        <svg
          viewBox={`${VIEWBOX_X} ${VIEWBOX_Y} ${VIEWBOX_W} ${VIEWBOX_H}`}
          className="block h-auto w-full"
          role="img"
          aria-label={`Distribusi status dari ${safeTotal} lamaran: ${description}`}
        >
          <defs>
            <filter id={shadowId} x="-30%" y="-30%" width="160%" height="180%">
              <feGaussianBlur stdDeviation="24" />
            </filter>

            {segments.map((segment) => (
              <g key={segment.status}>
                <linearGradient
                  id={segment.topId}
                  x1={segment.style.topVector[0]}
                  y1={segment.style.topVector[1]}
                  x2={segment.style.topVector[2]}
                  y2={segment.style.topVector[3]}
                >
                  <stop offset="0%" stopColor={segment.style.top[0]} />
                  <stop offset="100%" stopColor={segment.style.top[1]} />
                </linearGradient>
                <linearGradient id={segment.sideId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={segment.style.side[0]} />
                  <stop offset="100%" stopColor={segment.style.side[1]} />
                </linearGradient>
              </g>
            ))}
          </defs>

          <ellipse
            ref={shadowRef}
            cx={718}
            cy={730}
            rx={610}
            ry={155}
            fill="#344b9b"
            opacity=".24"
            filter={`url(#${shadowId})`}
          />

          <g ref={pieFloatRef}>
            {segments.length > 0 ? (
              <g ref={pieLayerRef}>
                {explodedInFront ? (
                  <>
                    {renderNonExplodedGroup()}
                    {renderExplodedGroup()}
                  </>
                ) : (
                  <>
                    {renderExplodedGroup()}
                    {renderNonExplodedGroup()}
                  </>
                )}
              </g>
            ) : (
              <>
                <ellipse
                  cx={CENTER_X}
                  cy={CENTER_Y + DEPTH}
                  rx={RADIUS_X}
                  ry={RADIUS_Y}
                  fill="rgba(180, 196, 240, 0.55)"
                />
                <ellipse
                  cx={CENTER_X}
                  cy={CENTER_Y}
                  rx={RADIUS_X}
                  ry={RADIUS_Y}
                  fill="rgba(255, 255, 255, 0.55)"
                  stroke="rgba(255, 255, 255, 0.85)"
                  strokeWidth="4.5"
                />
              </>
            )}
          </g>
        </svg>

        {segments.length > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0">
            {segments
              .filter((segment) => segment.sweep >= 16)
              .map((segment) => {
                const { x, y } = getLabelPosition(segment, segments.length)
                const measured = boxSize.width > 0 && boxSize.height > 0

                return (
                  <span
                    key={`${segment.status}-label`}
                    ref={(el) => {
                      labelRefs.current[segment.status] = el
                    }}
                    className="font-display absolute select-none font-extrabold leading-none text-white"
                    style={{
                      left: measured ? 0 : `${((x - VIEWBOX_X) / VIEWBOX_W) * 100}%`,
                      top: measured ? 0 : `${((y - VIEWBOX_Y) / VIEWBOX_H) * 100}%`,
                      fontSize: `${labelFontSize}px`,
                      letterSpacing: '-0.026em',
                      textShadow: '0 3px 8px rgba(15, 28, 72, 0.36)',
                      willChange: 'transform',
                      backfaceVisibility: 'hidden',
                    }}
                  >
                    <span className="block -translate-x-1/2 -translate-y-1/2">
                      {segment.percentage}%
                    </span>
                  </span>
                )
              })}
          </div>
        )}
      </div>

      <ul className="sr-only" aria-label="Rincian distribusi status">
        {distribution.map((item) => (
          <li key={item.status}>
            {item.status}: {item.count} ({Math.round(Number(item.percentage) || 0)}%)
          </li>
        ))}
      </ul>
    </motion.div>
  )
}
