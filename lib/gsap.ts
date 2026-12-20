"use client"

// Single place where GSAP and its plugins are registered.
// Always import gsap / ScrollTrigger / SplitText / useGSAP from here, never from "gsap" directly.
import gsap from "gsap"
import { ScrollTrigger } from "gsap/ScrollTrigger"
import { SplitText } from "gsap/SplitText"
import { useGSAP } from "@gsap/react"

import { duration, ease } from "@/lib/motion"

if (typeof window !== "undefined") {
  gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText)
  gsap.defaults({ ease: ease.out, duration: duration.slow })
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
