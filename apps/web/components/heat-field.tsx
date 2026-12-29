"use client"

import { useEffect, useRef } from "react"

import { FRAME_MS } from "@/config/ui"

export type StageName = "heat" | "tide" | "dusk" | "acid"

type Color = [
  number,
  number,
  number,
]

const RAMPS: Record<
  StageName,
  [
    Color,
    Color,
    Color,
  ]
> = {
  heat: [
    [
      0.24,
      0.06,
      0.1,
    ],
    [
      0.72,
      0.16,
      0.13,
    ],
    [
      1,
      0.46,
      0.2,
    ],
  ],
  tide: [
    [
      0.08,
      0.12,
      0.28,
    ],
    [
      0.15,
      0.3,
      0.82,
    ],
    [
      0.24,
      0.74,
      0.95,
    ],
  ],
  dusk: [
    [
      0.17,
      0.09,
      0.3,
    ],
    [
      0.44,
      0.25,
      0.88,
    ],
    [
      0.95,
      0.42,
      0.74,
    ],
  ],
  acid: [
    [
      0.1,
      0.18,
      0.07,
    ],
    [
      0.3,
      0.52,
      0.1,
    ],
    [
      0.72,
      0.86,
      0.22,
    ],
  ],
}

const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`

const FRAGMENT = `precision highp float;
uniform vec2 size;uniform vec2 pointer;uniform float time;uniform float pulse;uniform vec3 low;uniform vec3 mid;uniform vec3 high;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return noise(p)*.55+noise(p*2.03+7.1)*.3+noise(p*4.1+3.7)*.15;}
void main(){
  vec2 uv=(gl_FragCoord.xy-.5*size)/min(size.x,size.y);
  float r=length(uv);
  float ring=exp(-pow((r-pulse*1.5)*5.,2.))*exp(-pulse*1.6);
  vec2 p=uv*1.15+normalize(uv+.0001)*ring*-.22;
  vec2 warp=vec2(fbm(p*1.4+time*.11),fbm(p*1.4+vec2(5.2,1.3)-time*.09));
  float flow=fbm(p*1.1+warp*2.1+time*.05);
  float heat=smoothstep(.36,.78,flow)*(.35+.65*smoothstep(.1,.95,r));
  heat+=ring*.75+.3*exp(-dot(uv-pointer,uv-pointer)*7.);
  heat=clamp(heat,0.,1.15);
  vec3 ink=vec3(.071,.067,.078);
  vec3 color=mix(ink,low,smoothstep(0.,.3,heat));
  color=mix(color,mid,smoothstep(.25,.65,heat));
  color=mix(color,high,smoothstep(.6,1.1,heat));
  color+=(hash(gl_FragCoord.xy+fract(time)*61.)-.5)*.03;
  gl_FragColor=vec4(color,1.);
}`

const createProgram = (gl: WebGLRenderingContext) => {
  const program = gl.createProgram()
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null

    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }

  gl.linkProgram(program)

  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null
}

type Props = { stage: StageName; pulseKey: number }

export const HeatField = ({ stage, pulseKey }: Props) => {
  const canvas = useRef<HTMLCanvasElement>(null)

  const target = useRef(RAMPS[stage])
  const pulseAt = useRef(0)

  useEffect(() => {
    target.current = RAMPS[stage]
  }, [stage])

  useEffect(() => {
    pulseAt.current = performance.now()
  }, [pulseKey])

  useEffect(() => {
    const view = canvas.current!
    const gl = view.getContext("webgl", {
      alpha: false,
      antialias: false,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    })

    const program = gl && createProgram(gl)
    if (!gl || !program) return

    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())

    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([
        -1,
        -1,
        3,
        -1,
        -1,
        3,
      ]),
      gl.STATIC_DRAW
    )

    gl.enableVertexAttribArray(0)
    gl.bindAttribLocation(program, 0, "a")
    gl.vertexAttribPointer(gl.getAttribLocation(program, "a"), 2, gl.FLOAT, false, 0, 0)

    const at = (name: string) => gl.getUniformLocation(program, name)
    const [
      size,
      pointer,
      time,
      pulse,
    ] = [
      at("size"),
      at("pointer"),
      at("time"),
      at("pulse"),
    ]

    const ramp = [
      at("low"),
      at("mid"),
      at("high"),
    ]

    const colors = target.current.flat()

    const aim = { x: 0, y: 0 }
    const spot = { x: 0, y: 0 }

    const resize = () => {
      const scale = Math.min(1, 640 / Math.max(view.clientWidth, view.clientHeight, 1))
      view.width = Math.max(1, Math.round(view.clientWidth * scale))
      view.height = Math.max(1, Math.round(view.clientHeight * scale))
      gl.viewport(0, 0, view.width, view.height)
    }

    const onPointer = (event: PointerEvent) => {
      const side = Math.min(innerWidth, innerHeight)
      aim.x = (event.clientX - innerWidth / 2) / side
      aim.y = (innerHeight / 2 - event.clientY) / side
    }

    let frame = 0

    let previous = performance.now()
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw)
      if (now - previous < FRAME_MS - 2) return

      const step = Math.min((now - previous) / 1000, 0.1)

      previous = now

      const ease = 1 - Math.exp(-step * 4)
      target.current.flat().forEach((value, i) => (colors[i]! += (value - colors[i]!) * ease))
      spot.x += (aim.x - spot.x) * ease
      spot.y += (aim.y - spot.y) * ease
      gl.uniform2f(size, view.width, view.height)
      gl.uniform2f(pointer, spot.x, spot.y)
      gl.uniform1f(time, (now / 1000) % 1000)
      gl.uniform1f(pulse, Math.max(0, (now - pulseAt.current) / 1000))
      ramp.forEach((location, i) => gl.uniform3f(location, colors[i * 3]!, colors[i * 3 + 1]!, colors[i * 3 + 2]!))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    const observer = new ResizeObserver(resize)
    observer.observe(view)
    resize()
    window.addEventListener("pointermove", onPointer)
    frame = requestAnimationFrame(draw)

    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("pointermove", onPointer)
    }
  }, [])

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className='absolute inset-0 size-full'
    />
  )
}
