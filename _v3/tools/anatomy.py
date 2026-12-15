"""Shared contour construction in Three coordinates (Y up, front +Z)."""
from math import cos, sin, pi

def portrait(patch, face, skin, near, female):
    """Continue the face's own parametric columns down into the shirt.

    The back of the head joins the nape high under the hair. The front turns
    under the chin before reaching the throat. One connected surface means
    no internal domes, welded colour boundaries or separate neck cylinder.
    """
    segments = 48 if near else 36
    steps = 38 if near else 28
    join = 10 if near else 7
    # Side width, centre depth, sagittal radius, side level, lift behind,
    # chin offset and amount of light reaching the throat below the jaw.
    profile = [
        (.063,.005,.058,1.333,.000,.000,.61),
        (.065,.005,.061,1.370,.000,.000,.66),
        (.061,.005,.059,1.391,.000,.000,.79),
        (.057,.009,.056,1.414,.001,.004,.85),
        (.056,.012,.055,1.432,.003,.006,.80),
        (.058,.016,.056,1.443,.006,.001,.73),
        (.062,.023,.065,1.451,.008,-.014,.72),
        (.069,.029,.073,1.458,.007,-.025,.79),
        (.077,.034,.081,1.464,.005,-.026,.87),
        (.080,.039,.085,1.470,.004,-.022,.93),
    ]
    # Reserve real topology in the orbicularis region. Each ring follows the
    # corner rise, vermilion and central cleft across the visible facial plane.
    lip_levels=[1.475,1.478,1.4805,1.482,1.4845,1.486,1.487,1.4882,1.4901,1.492,1.494,1.4965,1.501]
    def sample(u,v):
        j = round(v*count)
        if j >= len(profile):
            k=j-len(profile)
            if k<len(lip_levels):
                level=lip_levels[k]
                return face(u,0,level)
            return face(u, .398+.602*(k-len(lip_levels))/(count-len(profile)-len(lip_levels)))
        a = (u-.5)*2*pi
        a *= .46+.54*abs(a/pi)**1.4
        f = cos(a)
        w, depth, r, y, rear, chin, brightness = profile[j]
        w *= (.92 if female else 1)
        r *= (.93 if female and j<7 else 1)
        # Raise the nape, lower the pointed chin and soften the masseter.
        height = y+rear*max(0,-f)**2+chin*max(0,f)**2
        x = sin(a)*w
        z = depth+f*r
        if j>=7:
            # Ease several rings into the exact original face coordinates.
            # Both camera distances use the same silhouette around the jaw.
            p, _ = face(u,0,lip_levels[0])
            t = ((j-6)/5)**3
            x += t*(p[0]-x)
            height += t*(p[1]-height)
            z += t*(p[2]-z)
        # Fade the baked throat shade fully before the cheek turns into the
        # jaw. A hard change of albedo at the first lip ring reads as a seam.
        fade = min(1,max(0,(1.475-height)/.048))
        return (x,height,z), skin*(1-(1-brightness)*fade*fade*(3-2*fade))
    # Fair the skin longitudinally. Fade under the lips to leave smile,
    # nose, cheeks and eye sockets in exact registration with the portrait.
    count = steps-join+len(profile)+len(lip_levels)-4
    grid = [[sample(i/segments,j/count) for i in range(segments)] for j in range(count+1)]
    for _ in range(12):
        for i in range(segments):
            column = [row[i][0] for row in grid]
            for j in range(2, len(profile)+12):
                p, c = grid[j][i]
                side = min(1,max(0,(abs(p[0])-.028)/.022)) if p[2]>.08 else 1
                t = .23*min(1,max(0,(1.485+.016*side-p[1])/.008))
                grid[j][i] = (tuple(v+t*(a+b-2*v) for v,a,b in zip(p,column[j-1],column[j+1])),c)
    patch(segments,count,lambda u,v:grid[round(v*count)][round(u*segments)])

def fit_trousers(verts, start, female):
    # Preserve the outseam and the joined inseam. Interpolating two circular leg
    # sections into one oval used to pinch the fabric at 77 cm above ground.
    for k in range(start, start + 21 * 21):
        x, depth, height = verts[k]
        if height < .55 or height > .865:
            continue
        half = abs(x)
        hip = max(0, 1 - ((height - .766) / .124) ** 2)
        width = (1.045 if female else 1.023)
        x *= 1 + (width - 1) * hip
        if height < .757:
            depth *= 1 + ((.19 if female else .145) if depth > 0 else .079) * hip
        else:
            # Start at the broader bridge of the two thighs and round out
            # the profile across the entire waistline.
            ratio = min(1, half / (.191 if height > .80 else .194))
            t = min(1, max(0, (height - .774) / .042))
            radius = (.124 if female else .121) + (.008 if depth > 0 else 0)
            contour = max(0,1-ratio**2.35)**.48
            depth = (1 if depth > 0 else -1) * radius * contour * (1 - .15 * (1 - t) * max(0, 1 - ratio * 2.5))
        verts[k] = (x, depth, height)
