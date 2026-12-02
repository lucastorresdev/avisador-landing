/* Parlantito en 3D, solo para mostrar: el exterior con las proporciones reales (70 x 118 x 60 mm).
   Se arma acá con código (WebGL, sin bibliotecas). No usa ni publica los archivos de la carcasa. */
(function () {
  "use strict";
  var lienzo = document.getElementById("modelo3d");
  if (!lienzo) return;

  var ANCHO = 70, ALTO = 118, FONDO = 60, RADIO = 8;

  function sinTresD() {
    // Si el equipo no puede dibujar en 3D, queda el dibujo de la portada
    var dibujo = document.querySelector(".escena .aparato");
    if (!dibujo) return;
    var copia = dibujo.cloneNode(true);
    copia.removeAttribute("class");
    copia.setAttribute("class", "fijo3d");
    lienzo.parentNode.classList.add("sin3d");
    lienzo.replaceWith(copia);
  }

  /* ------------------------------------------------ las dos caras, dibujadas en 2D */
  function cara(dibujar) {
    var c = document.createElement("canvas");
    c.width = 512; c.height = 1024;
    var g = c.getContext("2d");
    g.scale(512 / ANCHO, 1024 / ALTO);           // desde acá se dibuja en milímetros
    g.fillStyle = "#262624";
    g.fillRect(0, 0, ANCHO, ALTO);
    dibujar(g);
    return c;
  }

  function circulo(g, x, y, r, color) {
    g.fillStyle = color;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }

  function frente(logo) {
    return cara(function (g) {
      var cx = ANCHO / 2, cy = ALTO - 80.5;      // centro del parlante
      circulo(g, cx, cy, 19.4, "#4a4842");
      circulo(g, cx, cy, 18.7, "#222220");
      var paso = 4.4, radioHex = 3.2 / Math.sqrt(3);
      for (var j = -6; j <= 6; j++) {
        for (var i = -6; i <= 6; i++) {
          var x = i * paso + (Math.abs(j) % 2) * paso / 2, z = j * paso * Math.sqrt(3) / 2;
          if (Math.sqrt(x * x + z * z) + 1.6 > 17) continue;
          g.beginPath();
          for (var k = 0; k < 6; k++) {
            var a = Math.PI / 6 + k * Math.PI / 3;
            g.lineTo(cx + x + radioHex * Math.cos(a), cy + z + radioHex * Math.sin(a));
          }
          g.closePath();
          g.fillStyle = "#070707"; g.fill();
          g.strokeStyle = "#3b3a36"; g.lineWidth = 0.18; g.stroke();
        }
      }
      if (logo) g.drawImage(logo, cx - 9, 85, 18, 18 * logo.height / logo.width);
      else circulo(g, cx, 93, 8, "#ffcc1b");
      g.fillStyle = "#c99b00";
      g.fillRect(cx - 16, 107, 32, 1.1);
    });
  }

  function dorso() {
    return cara(function (g) {
      [[6, 6], [64, 6], [6, 112], [64, 112], [6, 44.5], [64, 44.5]].forEach(function (p) {
        circulo(g, p[0], ALTO - p[1], 3.2, "#141413");
        circulo(g, p[0], ALTO - p[1], 1.7, "#77746b");
      });
      var x = ANCHO - 25.5, y = ALTO - 6.8;       // conector USB-C
      function ovalo(ancho, alto, r, color) {
        g.fillStyle = color;
        g.beginPath();
        g.moveTo(x - ancho / 2 + r, y - alto / 2);
        g.arcTo(x + ancho / 2, y - alto / 2, x + ancho / 2, y + alto / 2, r);
        g.arcTo(x + ancho / 2, y + alto / 2, x - ancho / 2, y + alto / 2, r);
        g.arcTo(x - ancho / 2, y + alto / 2, x - ancho / 2, y - alto / 2, r);
        g.arcTo(x - ancho / 2, y - alto / 2, x + ancho / 2, y - alto / 2, r);
        g.fill();
      }
      ovalo(12, 6.8, 1.5, "#161615");
      ovalo(9, 3.4, 1.7, "#050505");
    });
  }

  /* ------------------------------------------------ la forma: prisma de esquinas redondeadas */
  function contorno(margen) {
    var w = ANCHO / 2 - margen, h = ALTO / 2 - margen, r = RADIO - margen, pts = [];
    [[w - r, h - r, 0], [-w + r, h - r, 90], [-w + r, -h + r, 180], [w - r, -h + r, 270]].forEach(function (e) {
      for (var i = 0; i <= 14; i++) {
        var a = (e[2] + i * 90 / 14) * Math.PI / 180;
        pts.push([e[0] + r * Math.cos(a), e[1] + r * Math.sin(a), Math.cos(a), Math.sin(a)]);
      }
    });
    return pts;
  }

  function malla() {
    var lados = [], delante = [], atras = [];
    function v(lista, x, y, z, nx, ny, nz, u, t) { lista.push(x, y, z, nx, ny, nz, u, t); }
    var f = FONDO / 2;
    // anillos de adelante hacia atrás: [z, margen, inclinación de la normal] (canto apenas redondeado)
    var anillos = [[f, 1.4, 90], [f - 0.45, 0.42, 45], [f - 1.4, 0, 0], [-f + 1.4, 0, 0], [-f + 0.45, 0.42, -45], [-f, 1.4, -90]];
    for (var a = 0; a < anillos.length - 1; a++) {
      var p = contorno(anillos[a][1]), q = contorno(anillos[a + 1][1]);
      for (var i = 0; i < p.length; i++) {
        var j = (i + 1) % p.length;
        var esquinas = [[p, i, a], [q, i, a + 1], [q, j, a + 1], [p, i, a], [q, j, a + 1], [p, j, a]];
        esquinas.forEach(function (e) {
          var pt = e[0][e[1]], an = anillos[e[2]], inc = an[2] * Math.PI / 180;
          v(lados, pt[0], pt[1], an[0], pt[2] * Math.cos(inc), pt[3] * Math.cos(inc), Math.sin(inc), 0, 0);
        });
      }
    }
    var tapa = contorno(1.4);
    function uv(x, y, espejo) { return [(espejo ? -x : x) / ANCHO + 0.5, y / ALTO + 0.5]; }
    for (var k = 0; k < tapa.length; k++) {
      var m = (k + 1) % tapa.length;
      [[0, 0], tapa[k], tapa[m]].forEach(function (pt) {
        var t = uv(pt[0], pt[1], false);
        v(delante, pt[0], pt[1], f, 0, 0, 1, t[0], t[1]);
      });
      [[0, 0], tapa[m], tapa[k]].forEach(function (pt) {
        var t = uv(pt[0], pt[1], true);
        v(atras, pt[0], pt[1], -f, 0, 0, -1, t[0], t[1]);
      });
    }
    return { datos: new Float32Array(lados.concat(delante, atras)), n: [lados.length / 8, delante.length / 8, atras.length / 8] };
  }

  /* ------------------------------------------------ dibujo */
  var VERTICES =
    "attribute vec3 p;attribute vec3 n;attribute vec2 t;uniform mat3 giro;uniform float aspecto;" +
    "varying vec3 vn;varying vec3 vp;varying vec2 vt;" +
    "void main(){vec3 q=giro*p;vn=giro*n;vp=q;vt=t;float dist=300.0;float k=3.9;" +
    "float w=dist-q.z;gl_Position=vec4(q.x*k/aspecto,q.y*k,(w-dist)*w/400.0,w);}";
  var PIXELES =
    "precision mediump float;varying vec3 vn;varying vec3 vp;varying vec2 vt;uniform sampler2D imagen;uniform float conImagen;" +
    "void main(){vec3 base=mix(vec3(0.150,0.149,0.141),texture2D(imagen,vt).rgb,conImagen);" +
    "vec3 n=normalize(vn);vec3 ojo=normalize(vec3(0.0,0.0,300.0)-vp);" +
    "vec3 luz=normalize(vec3(-0.45,0.65,0.62));vec3 luz2=normalize(vec3(0.85,0.15,-0.25));" +
    "float d=max(dot(n,luz),0.0);float s=pow(max(dot(n,normalize(luz+ojo)),0.0),28.0);" +
    "float borde=pow(1.0-max(dot(n,ojo),0.0),3.0);" +
    "vec3 c=base*(0.72+0.75*d)+vec3(0.11)*s+vec3(0.10,0.095,0.085)*borde;" +
    "c+=vec3(0.075,0.068,0.052)*max(dot(n,luz2),0.0);gl_FragColor=vec4(c,1.0);}";

  function iniciar(logo) {
    var gl = lienzo.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) return sinTresD();

    function sombreador(tipo, codigo) {
      var s = gl.createShader(tipo);
      gl.shaderSource(s, codigo); gl.compileShader(s);
      return s;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, sombreador(gl.VERTEX_SHADER, VERTICES));
    gl.attachShader(prog, sombreador(gl.FRAGMENT_SHADER, PIXELES));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return sinTresD();
    gl.useProgram(prog);

    var forma = malla();
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, forma.datos, gl.STATIC_DRAW);
    [["p", 3, 0], ["n", 3, 12], ["t", 2, 24]].forEach(function (a) {
      var lugar = gl.getAttribLocation(prog, a[0]);
      gl.enableVertexAttribArray(lugar);
      gl.vertexAttribPointer(lugar, a[1], gl.FLOAT, false, 32, a[2]);
    });

    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    function textura(img) {
      var t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return t;
    }
    var texFrente;
    try { texFrente = textura(frente(logo)); }
    catch (e) { texFrente = textura(frente(null)); }   // abierto como archivo suelto, sin el logo
    var texDorso = textura(dorso());

    var uGiro = gl.getUniformLocation(prog, "giro");
    var uAspecto = gl.getUniformLocation(prog, "aspecto");
    var uCon = gl.getUniformLocation(prog, "conImagen");
    gl.enable(gl.DEPTH_TEST);

    var yaw = -0.55, pitch = 0.16, visible = false, andando = false, tocando = null, quietoHasta = 0, antes = 0;
    var sinMovimiento = matchMedia("(prefers-reduced-motion: reduce)").matches;

    function dibujar() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var w = Math.round(lienzo.clientWidth * dpr), h = Math.round(lienzo.clientHeight * dpr);
      if (!w || !h) return;
      if (lienzo.width !== w || lienzo.height !== h) { lienzo.width = w; lienzo.height = h; }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      var cy = Math.cos(yaw), sy = Math.sin(yaw), cx = Math.cos(pitch), sx = Math.sin(pitch);
      // primero gira sobre sí mismo y después se inclina hacia quien mira (matriz por columnas)
      gl.uniformMatrix3fv(uGiro, false, [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy]);
      gl.uniform1f(uAspecto, w / h);
      gl.uniform1f(uCon, 0); gl.drawArrays(gl.TRIANGLES, 0, forma.n[0]);
      gl.uniform1f(uCon, 1);
      gl.bindTexture(gl.TEXTURE_2D, texFrente); gl.drawArrays(gl.TRIANGLES, forma.n[0], forma.n[1]);
      gl.bindTexture(gl.TEXTURE_2D, texDorso); gl.drawArrays(gl.TRIANGLES, forma.n[0] + forma.n[1], forma.n[2]);
    }

    function cuadro(ahora) {
      if (!visible) { andando = false; return; }
      var paso = Math.min((ahora - antes) / 1000, 0.05) || 0;
      antes = ahora;
      if (!sinMovimiento && !tocando && ahora > quietoHasta) yaw += paso * 0.45;
      dibujar();
      requestAnimationFrame(cuadro);
    }
    function arrancar() {
      if (andando) return;
      andando = true;
      requestAnimationFrame(cuadro);
    }

    lienzo.addEventListener("pointerdown", function (e) {
      tocando = { x: e.clientX, y: e.clientY };
      lienzo.setPointerCapture(e.pointerId);
    });
    lienzo.addEventListener("pointermove", function (e) {
      if (!tocando) return;
      yaw += (e.clientX - tocando.x) * 0.011;
      pitch = Math.max(-0.5, Math.min(0.6, pitch + (e.clientY - tocando.y) * 0.006));
      tocando = { x: e.clientX, y: e.clientY };
    });
    function soltar() { tocando = null; quietoHasta = performance.now() + 2500; }
    lienzo.addEventListener("pointerup", soltar);
    lienzo.addEventListener("pointercancel", soltar);
    lienzo.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      yaw += e.key === "ArrowLeft" ? -0.25 : 0.25;
      quietoHasta = performance.now() + 2500;
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (vistas) {
        visible = vistas[vistas.length - 1].isIntersecting;
        if (visible) arrancar();
      }).observe(lienzo);
    } else { visible = true; arrancar(); }
    dibujar();
  }

  function cargar() {
    var logo = new Image();
    logo.onload = function () { iniciar(logo); };
    logo.onerror = function () { iniciar(null); };
    logo.src = "assets/emblema.png";
  }

  // Recién se arma cuando la persona se está acercando a la sección
  if ("IntersectionObserver" in window) {
    var espera = new IntersectionObserver(function (vistas) {
      if (!vistas.some(function (v) { return v.isIntersecting; })) return;
      espera.disconnect();
      cargar();
    }, { rootMargin: "500px 0px" });
    espera.observe(lienzo);
  } else cargar();
})();
