Scripted Node Lite
==================

.. contents:: On this page
   :local:
   :depth: 2


Functionality
-------------

This node runs a Python script as a Sverchok node. The script declares its own sockets.
Use it when there is no standard node for a task, to replace a group of nodes with a few
lines of code, or to prototype a new standard node.

This page has two parts. `Features`_ is a plain list, from basic to advanced. The
`Walkthrough`_ after it explains the same features with worked examples.


Features
--------

Basic
~~~~~

**Loading a script**

- Choose a text from the drop-down on the node, and press the plug button beside it.
- Or press Ctrl+Shift+Enter in the Text Editor.
- The script is stored in the node. It is saved with the .blend file, and exported with the tree.

**Templates**

- More than a hundred scripts are included, in ``node_scripts/SNLite_templates``.
- Load one from the **SNLite templates** menu on an empty node or in the side panel (N).
- Search them by name with the magnifying glass.
- In the side panel, **To Node** loads a template into the node. **To TextBlok** only makes a text.

.. image:: ../../../docs/assets/nodes/script/snlite_empty_node.png
  :target: ../../../docs/assets/nodes/script/snlite_empty_node.png
  :width: 360px

**Keyboard shortcuts** (in the Text Editor)

- **Ctrl+Enter** reloads the node that uses this text.
- **Ctrl+Shift+Enter** does the same, or adds a new node if no node uses the text.

**Node controls**

- **Animate Node**: update on every frame change. On by default.
- **Interactive**: update when the scene changes. On by default.
- **Update Node**: run the script again.
- **Reload**: read the text again, then run it.
- **Clear**: remove the script from the node.
- **raise errors**: an error stops the tree at this node, colours the node red and shows the
  message above it. When off, errors are only printed to the system console. On by default.

**Directive**

- The triple quoted text at the top of the script. It declares sockets and options, one per line.
  It is also called the *header*.
- It must be the first triple quoted text in the script.

.. code-block:: python

   """
   in  radius  s  d=1.0  n=2
   in  points  v
   out verts   v
   """
   verts.append([(radius, 0, 0)])

**Inputs**: ``in name type`` or ``in name type d=default n=nestedness``

- The name becomes a variable in the script.
- Default and nestedness are given together, in that order, or not at all.
- Without them, the variable is ``None`` until the socket is connected.
- Only the value after the ``=`` is read. ``d=1.0 n=2``, ``default=1.0 nested=2`` and ``.=1.0 .=2``
  are the same.
- No comment is allowed at the end of the line.

**Outputs**: ``out name type``

- The name becomes an empty list in the script. Fill it, or assign to it.
- Whatever it holds when the script ends is sent to the socket.

**Socket types**

+--------+--------------------------+--------+--------------------------+
| Code   | Type                     | Code   | Type                     |
+========+==========================+========+==========================+
| ``v``  | Vertices, vectors        | ``C``  | Curves                   |
+--------+--------------------------+--------+--------------------------+
| ``s``  | Numbers, lists, edges,   | ``S``  | Surfaces                 |
|        | faces                    |        |                          |
+--------+--------------------------+--------+--------------------------+
| ``m``  | Matrices                 | ``So`` | Solids                   |
+--------+--------------------------+--------+--------------------------+
| ``o``  | Blender objects          | ``SF`` | Scalar fields            |
+--------+--------------------------+--------+--------------------------+
| ``c``  | Colors                   | ``VF`` | Vector fields            |
+--------+--------------------------+--------+--------------------------+
| ``T``  | Text                     | ``D``  | Dictionaries             |
+--------+--------------------------+--------+--------------------------+
| ``FP`` | File paths               |        |                          |
+--------+--------------------------+--------+--------------------------+

**Defaults**

- On an ``s`` socket, an integer (``d=12``) gives an integer slider, and a float (``d=1.0``) gives a float slider.
- Tuples and lists are accepted, without a slider: ``d=(0,0,1)``.
- No spaces inside the value. ``d=(0, 0, 1)`` breaks the line.

**Nestedness**

+---------+--------------------------------------+-------------------------------------+
| Setting | Same as                              | Use                                 |
+=========+======================================+=====================================+
| ``n=2`` | ``socket.sv_get()[0][0]``            | a single value                      |
+---------+--------------------------------------+-------------------------------------+
| ``n=1`` | ``socket.sv_get()[0]``               | the first object only               |
+---------+--------------------------------------+-------------------------------------+
| ``n=0`` | ``socket.sv_get()``                  | all objects                         |
+---------+--------------------------------------+-------------------------------------+

- Left out, it works like ``n=0``.
- It applies to connected data. An unconnected input gives the default as written, or the
  number on the slider.


Intermediate
~~~~~~~~~~~~

**Names available without an import**

+------------------------------------------------+------------------------------------------------------------+
| Name                                           | What it is                                                 |
+================================================+============================================================+
| ``self``                                       | The node                                                   |
+------------------------------------------------+------------------------------------------------------------+
| ``np``, ``bpy``                                | NumPy and Blender's Python API                             |
+------------------------------------------------+------------------------------------------------------------+
| ``vectorize(list_of_inputs)``                  | Makes inputs equally long, by repeating the last value     |
+------------------------------------------------+------------------------------------------------------------+
| ``bmesh_from_pydata(verts, edges, faces)``     | Makes a bmesh. Add ``normal_update=True`` for normals      |
+------------------------------------------------+------------------------------------------------------------+
| ``pydata_from_bmesh(bm)``                      | Returns verts, edges and faces                             |
+------------------------------------------------+------------------------------------------------------------+
| ``get_user_dict()``, ``reset_user_dict()``     | This node's memory between updates                         |
+------------------------------------------------+------------------------------------------------------------+
| ``ddir(thing, filter_str=None)``               | ``dir()`` without the double underscore names              |
+------------------------------------------------+------------------------------------------------------------+
| ``cprint(message)``, ``console_print``         | Print to Blender's Python Console                          |
+------------------------------------------------+------------------------------------------------------------+

**Required inputs**: ``>in name type``

- The script does not run until every required input is connected and has data.
- Takes no default or nestedness. The data arrives as with ``n=0``.
- A comment is allowed at the end of the line.

**Labelled inputs**: ``+in name type d=default n=nestedness name="Any label"``

- Shows the label on the node. The variable keeps the short name.
- Spaces are allowed in the label and in the default.

.. code-block:: python

   """
   +in dir   v  d=(0, 0, 1)  n=2  name="Direction of travel"
   +in dist  s  d=2.0        n=2  name="Distance"
   out verts v
   """
   verts.append([(0, 0, 0), tuple(dist * axis for axis in dir)])

**Parameter injection**: ``inject``

- Adds a list called ``parameters``, holding all inputs in the order they are declared.
- Usually combined with ``vectorize``.

.. code-block:: python

   """
   in  x  s  d=1.0  n=1
   in  y  s  d=2.0  n=1
   out verts v
   inject
   """
   for x, y in zip(*vectorize(parameters)):
       verts.append([(x, y, 0)])

**Enums**: ``enum = A B C`` and ``enum2 = D E``

- The chosen options are in ``self.custom_enum`` and ``self.custom_enum_2``.
- Options are separated by one space, and contain no spaces.
- They are not drawn until you draw them in ``ui``.

**Custom UI**: ``def ui(self, context, layout)``

- Draws on the node, below the standard buttons. Accepts anything a Blender panel's ``layout`` does.

.. code-block:: python

   """
   out verts v
   enum = low high
   enum2 = raw clean
   """
   def ui(self, context, layout):
       layout.prop(self, 'custom_enum', expand=True)
       layout.prop(self, 'custom_enum_2', expand=True)

   verts.append([(0, 0, 1 if self.custom_enum == 'high' else 0)])


Advanced
~~~~~~~~

**Buttons (operator callback)**

- ``self.make_operator('name')`` registers a function of the script as a button action.
- Draw it with ``node.scriptlite_custom_callback``, and set ``cb_name`` to the function's name.
- The function has access to ``self`` and the names listed above, but not to the script's variables
  or imports.
- ``self.process_node(context)`` updates the node from inside the function.

.. code-block:: python

   """
   in  verts v
   out total s
   """
   def show_me(self, context):
       print(self.inputs['verts'].sv_get(default=[]))

   self.make_operator('show_me')

   def ui(self, context, layout):
       button = layout.operator('node.scriptlite_custom_callback', text='show me')
       button.cb_name = 'show_me'

   total.append([len(verts or [])])

**Custom properties**

- Values stored as ``self['name']`` are saved in the .blend file.
- They can be drawn with ``layout.prop(self, '["name"]')``. See the ``custom_properties.py`` template.

**One-time setup**: ``def setup()``

- Runs once, when the script is loaded or reloaded.
- Everything it defines is available to the script. No ``return`` is needed.
- It reads input values once, and does not follow later changes.

**Per node storage**

- ``get_user_dict()`` returns a dictionary that is kept between updates and reloads.
- ``reset_user_dict()`` empties it.
- It is not saved with the file.

**Includes**: ``include <text_name>``

- Stores another text of the .blend with the node, for export as JSON or a gist.
- It does not import that text. Use ``bpy.data.texts['text_name'].as_module()``.

**Text picker**: ``fh`` or ``filehandler``

- Shows a drop-down of Blender's texts on the node. The chosen name is in ``self.user_filename``.

**Mute behaviour**: ``def sv_internal_links(self)``

- Returns pairs of input and output sockets that are connected while the node is muted.
- Without it, the first input goes to the first output, the second to the second, and so on.

.. code-block:: python

   """
   in  verts   v
   in  offset  s  d=1.0  n=2
   out count   s
   out moved   v
   """
   def sv_internal_links(self):
       return [(self.inputs['verts'], self.outputs['moved'])]

   for obj in verts or []:
       count.append([len(obj)])
       moved.append([(x, y, z + offset) for x, y, z in obj])

**Numba**

- ``from sverchok.utils.decorators_compilation import njit, numba_uncache``
- Decorate with ``@njit()``. Without Numba installed, the function runs as normal Python.
- Compiled functions are remembered by name. After an edit, call ``numba_uncache('function_name')``
  or rename the function.
- ``cache=True`` does not work in SNLite.

**Custom curves, surfaces and fields**

- A script can define a class based on ``SvCurve``, ``SvSurface``, ``SvScalarField`` or
  ``SvVectorField``, and send an instance to an output of the matching type.
- The base classes are in ``sverchok.utils.curve``, ``sverchok.utils.surface`` and
  ``sverchok.utils.field``.

**External libraries**

- Any library installed in Blender's Python can be imported. The ``pip_install_example.py``
  template installs one from inside Blender.


Walkthrough
-----------

.. image:: ../../../docs/assets/nodes/script/snlite_reaction_diffusion.png
  :target: ../../../docs/assets/nodes/script/snlite_reaction_diffusion.png

This part is for reading from start to end. It begins with a circle of points and ends with the
simulation pictured above. If you can read a ``for`` loop and know what a list is, you know
enough to start. You do not need to know what a class is.


Why put a script in a node?
~~~~~~~~~~~~~~~~~~~~~~~~~~~

Here is an ordinary Blender script. It places twelve points in a circle.

.. code-block:: python

   import bpy
   from math import sin, cos, pi

   count = 12
   radius = 1.0

   points = []
   for i in range(count):
       angle = 2 * pi * i / count
       points.append((radius * cos(angle), radius * sin(angle), 0))

   mesh = bpy.data.meshes.new('circle')
   mesh.from_pydata(points, [], [])
   circle = bpy.data.objects.new('circle', mesh)
   bpy.context.collection.objects.link(circle)

It works, but it works once. To try another radius you edit the number, run the script again, and
delete the old circle. To do something with the points, you have to keep writing.

Inside a node, the same script behaves differently:

- ``count`` and ``radius`` become sliders. Move one, and the script runs again by itself.
- Another node can supply those numbers instead of you.
- The points go to the next node, so you don't need code to display them, move them or turn
  them into something else.

Only the middle of the script is really about circles. That is the part you keep.


Your first script
~~~~~~~~~~~~~~~~~

Compare this with the script above. The loop is exactly the same.

.. code-block:: python

   """
   in  count   s  d=12   n=2
   in  radius  s  d=1.0  n=2
   out verts   v
   """
   from math import sin, cos, pi

   points = []
   for i in range(count):
       angle = 2 * pi * i / count
       points.append((radius * cos(angle), radius * sin(angle), 0))

   verts.append(points)

Two things changed:

- **The start.** Instead of ``count = 12``, a line at the top says that ``count`` comes *in* from
  the node, and is 12 until you change it. You then use ``count`` like any other variable.
- **The end.** Instead of building a Blender object, you add the points to ``verts``, which
  goes *out* of the node. SNLite has already made ``verts`` for you, as an empty list.

The lines between the triple quotes are called the *directive*. They are not Python. They
are a list of what the node should have on its left and right side. Read the first one like
this:

.. code-block:: text

   in  count  s  d=12  n=2

   "Give the node an input called count. It holds numbers (s), and
    starts at 12. I want a single number (n=2)."

The other letters and options are listed under `Basic`_. For now, use ``n=2`` whenever you
want one number. The section on `Nesting`_ explains why.

**To run it:**

1. Open a Sverchok node editor and make a new node tree, if you don't have one yet.
2. In a Text Editor, make a new text, name it ``circle.py`` and paste the script in.
3. In the node editor, add **Script > Scripted Node Lite**.
4. On the node, choose ``circle.py`` from the drop-down and press the plug button beside it. The
   sliders and the output appear.
5. Add a **Viewer Draw** node and connect ``verts`` to its first input.

.. image:: ../../../docs/assets/nodes/script/snlite_first_script.png
  :target: ../../../docs/assets/nodes/script/snlite_first_script.png

Drag ``count`` and ``radius``. That is a working node, and you wrote it.

Next time you can skip steps 3 and 4. Press **Ctrl+Shift+Enter** in the Text Editor, and the
node is added with the script already loaded.

.. note::

   **If you have looked at how Sverchok's own nodes are made:** each of them is a Python class. It
   declares its sockets and properties, says how to draw itself, fetches and nests its data, and is
   registered with Blender and listed in a menu. After a change, you usually restart Blender.
   SNLite is one such node, written once, that does all of this for you and leaves an
   empty space for your script.


Edit, reload, repeat
~~~~~~~~~~~~~~~~~~~~

Change something in the script, then press **Ctrl+Enter** in the Text Editor. The node
reads the script again and updates. That is the whole working cycle.

Try it: add two lines to the directive and two lines to the end, and the points become
a polygon.

.. code-block:: python

   """
   in  count   s  d=12   n=2
   in  radius  s  d=1.0  n=2
   out verts   v
   out edges   s
   out faces   s
   """
   from math import sin, cos, pi

   points = []
   for i in range(count):
       angle = 2 * pi * i / count
       points.append((radius * cos(angle), radius * sin(angle), 0))

   verts.append(points)
   edges.append([(i, (i + 1) % count) for i in range(count)])
   faces.append([list(range(count))])

Sockets that you kept keep their links and slider values.


Nesting
~~~~~~~

This is the part to read slowly. It is easier to use than to explain.

Sverchok sends lists of objects down its wires, even if there is only one object. A single
number arrives as ``[[20]]``, and the vertices of two objects arrive as two lists inside
a list. The ``n`` value says how many of those outer layers to remove before your
script sees the data.

Suppose these are connected to a socket:

.. code-block:: python

   numbers  = [[20, 30, 40], [50, 60]]
   vertices = [[(0, 0, 0), (1, 0, 0)], [(5, 5, 5)]]

Then your variable holds:

+---------+-------------------------------+--------------------------------+---------------------------------+
| Setting | With the numbers              | With the vertices              | Use it when you want            |
+=========+===============================+================================+=================================+
| ``n=2`` | ``20``                        | ``(0, 0, 0)``                  | one value: a radius, a count    |
+---------+-------------------------------+--------------------------------+---------------------------------+
| ``n=1`` | ``[20, 30, 40]``              | ``[(0, 0, 0), (1, 0, 0)]``     | only the first object           |
+---------+-------------------------------+--------------------------------+---------------------------------+
| ``n=0`` | ``[[20, 30, 40], [50, 60]]``  | everything                     | every object, one after another |
+---------+-------------------------------+--------------------------------+---------------------------------+

Leaving out both default and nesting gives you the same data as ``n=0``.

Outputs need the same outer layers put back. That is why the first script ends with
``verts.append(points)`` and not ``verts = points``: ``points`` is one object, and
``verts`` is the list of objects.

If you are not sure what is on a wire, connect a **Stethoscope** node to it.

.. note::

   Nesting is only removed from connected data. With nothing connected, the variable is
   the default exactly as you wrote it, or the plain number on the slider.


From one object to many
~~~~~~~~~~~~~~~~~~~~~~~

A Sverchok node is expected to make five circles when it is sent five radii. In
a script, that is a loop. The ``vectorize`` function prepares the inputs for it: it
wraps single values in a list, then repeats the last value of the shorter lists until
all are equally long.

.. code-block:: python

   """
   in  count   s  d=6    n=1
   in  radius  s  d=1.0  n=1
   in  height  s  d=0.0  n=1
   out verts   v
   out edges   s
   """
   from math import sin, cos, pi

   def polygon(count, radius, height):
       angles = [2 * pi * i / count for i in range(count)]
       points = [(radius * cos(a), radius * sin(a), height) for a in angles]
       loop = [(i, (i + 1) % count) for i in range(count)]
       return points, loop

   for settings in zip(*vectorize([count, radius, height])):
       points, loop = polygon(*settings)
       verts.append(points)
       edges.append(loop)

.. image:: ../../../docs/assets/nodes/script/snlite_many_objects.png
  :target: ../../../docs/assets/nodes/script/snlite_many_objects.png

``n=1`` lets a whole list of numbers through. The sliders still work, because
``vectorize`` accepts single numbers as well.

If you add the word ``inject`` to the directive, on a line of its own, SNLite also makes a
list called ``parameters`` that holds all the inputs in order. The loop can then be
written as ``for settings in zip(*vectorize(parameters)):``.


When something goes wrong
~~~~~~~~~~~~~~~~~~~~~~~~~

- **Read the message.** It appears above the node. The system console has the full
  story, including the line number.
- **Print.** ``print()`` writes to the system console. ``cprint()`` writes to
  Blender's own Python Console, if one is open.
- **Look inside.** ``ddir(thing)`` lists what an object can do, without the double
  underscore names. ``ddir(thing, "normal")`` keeps only the names that contain "normal".

.. image:: ../../../docs/assets/nodes/script/snlite_error.png
  :target: ../../../docs/assets/nodes/script/snlite_error.png

+-----------------------------------------------+---------------------------------------------------------------+
| What you see                                  | Likely reason                                                 |
+===============================================+===============================================================+
| ``'NoneType' object is not iterable``         | An input without a default is not connected yet. Connect it,  |
|                                               | give it a default, or declare it with ``>in``.                |
+-----------------------------------------------+---------------------------------------------------------------+
| The node has no sockets                       | A mistake in the directive. Look for a space inside a         |
|                                               | default, or a default without nesting.                        |
+-----------------------------------------------+---------------------------------------------------------------+
| ``not enough values to unpack`` on reload     | There is a comment at the end of an ``in`` or ``out`` line.   |
+-----------------------------------------------+---------------------------------------------------------------+
| Nothing is drawn, and there is no error       | The output has one layer of nesting too few or too many.      |
|                                               | Check it with a Stethoscope.                                  |
+-----------------------------------------------+---------------------------------------------------------------+

The templates contain little defensive code, so many of them turn red until their
inputs are connected. That is deliberate. It is useful to hear about unexpected
input straight away, and the node recovers as soon as the input makes sense.


NumPy
~~~~~

NumPy is available as ``np`` without an import. It replaces loops over points with
arithmetic on whole arrays. Here is a 3D Lissajous curve of a thousand points:

.. code-block:: python

   """
   in  count   s  d=1000  n=2
   in  k1      s  d=3     n=2
   in  k2      s  d=2     n=2
   in  k3      s  d=7     n=2
   in  phase   s  d=0.5   n=2
   out verts   v
   out edges   s
   """
   t = np.linspace(0, 2 * np.pi, count)
   curve = np.column_stack([np.sin(k1 * t + phase), np.cos(k2 * t), np.sin(k3 * t)])

   verts.append(curve.tolist())
   edges.append([(i, i + 1) for i in range(count - 1)])

.. image:: ../../../docs/assets/nodes/script/snlite_lissajous.png
  :target: ../../../docs/assets/nodes/script/snlite_lissajous.png

Many nodes accept NumPy arrays directly, but not all of them do. ``tolist()`` gives you
plain Python data, which works everywhere.


Working on incoming meshes
~~~~~~~~~~~~~~~~~~~~~~~~~~

Blender's ``bmesh`` module does the heavy lifting on existing geometry: extrude, bevel,
inset, subdivide, dissolve. Two helpers convert Sverchok data to a bmesh and back.

.. code-block:: python

   """
   >in verts      v
   >in faces      s
   in  thickness  s  d=0.04  n=2
   in  depth      s  d=0.12  n=2
   out new_verts  v
   out new_edges  s
   out new_faces  s
   """
   import bmesh

   for v, f in zip(verts, faces):
       bm = bmesh_from_pydata(v, [], f, normal_update=True)
       bmesh.ops.inset_individual(
           bm, faces=bm.faces[:], thickness=thickness, depth=depth)
       v, e, f = pydata_from_bmesh(bm)
       bm.free()

       new_verts.append(v)
       new_edges.append(e)
       new_faces.append(f)

.. image:: ../../../docs/assets/nodes/script/snlite_bmesh.png
  :target: ../../../docs/assets/nodes/script/snlite_bmesh.png

``>in`` marks an input as *required*. The script does not run until every required input
is connected and has data, so there is no error while you are still wiring the tree. These
lines take no default or nesting, and the data arrives as it would with ``n=0``.


Buttons and menus
~~~~~~~~~~~~~~~~~

Write a function called ``ui`` and SNLite draws it on the node. It works like the
``draw`` function of any Blender panel, so anything you can do with ``layout`` there,
you can do here.

For a choice between options, put an ``enum`` line in the directive. Separate the options
with a single space. The chosen option is in ``self.custom_enum``, and ``self`` is
the node.

.. code-block:: python

   """
   in  cells   s  d=60   n=2
   in  height  s  d=0.6  n=2
   enum = ripple saddle eggbox
   out verts   v
   out faces   s
   """
   def ui(self, context, layout):
       layout.prop(self, 'custom_enum', expand=True)

   side = np.linspace(-2, 2, cells)
   x, y = np.meshgrid(side, side)

   if self.custom_enum == 'ripple':
       z = np.cos(6 * np.hypot(x, y)) / (1 + np.hypot(x, y))
   elif self.custom_enum == 'saddle':
       z = (x**2 - y**2) / 4
   else:
       z = np.sin(4 * x) * np.sin(4 * y) / 2

   verts.append(np.column_stack([x.ravel(), y.ravel(), height * z.ravel()]).tolist())

   index = np.arange(cells * cells).reshape(cells, cells)
   quads = [index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]]
   faces.append(np.stack(quads, axis=-1).reshape(-1, 4).tolist())

.. image:: ../../../docs/assets/nodes/script/snlite_enum.png
  :target: ../../../docs/assets/nodes/script/snlite_enum.png

There is room for a second menu: ``enum2 =`` in the directive, and ``self.custom_enum_2``
in the script.

**Your own button** takes three steps: write a function, register it with
``self.make_operator``, and draw it. This one gives a random walk a new seed each time
you press it:

.. code-block:: python

   """
   in  count  s  d=2000  n=2
   in  step   s  d=0.1   n=2
   out verts  v
   out edges  s
   """
   def new_seed(self, context):
       self['seed'] = self.get('seed', 0) + 1
       self.process_node(context)

   self.make_operator('new_seed')

   def ui(self, context, layout):
       button = layout.operator('node.scriptlite_custom_callback', text='New walk')
       button.cb_name = 'new_seed'

   random = np.random.default_rng(self.get('seed', 0))
   moves = random.normal(scale=step, size=(count, 3))

   verts.append(np.cumsum(moves, axis=0).tolist())
   edges.append([(i, i + 1) for i in range(count - 1)])

Three things to know:

- The button's function runs on its own, outside your script. It can use ``self`` and
  the names listed under `Intermediate`_, but not your variables or imports. Import what it needs
  inside the function.
- ``self.process_node(context)`` updates this node and everything after it.
- Values stored on the node, such as ``self['seed']``, are saved in the .blend file. They can be
  drawn as sliders and colour pickers too. The ``custom_properties.py`` template shows how.


Remembering things
~~~~~~~~~~~~~~~~~~

A script runs from top to bottom each time the node updates, and forgets everything in
between. Two features let you keep data.

**setup()** runs once, when the script is loaded or reloaded. Everything it defines is available to the
rest of the script. Use it for slow preparation, like reading a file or building a
lookup table:

.. code-block:: python

   """
   in  index    s  d=0  n=2
   out squares  s
   """
   def setup():
       table = [i * i for i in range(100_000)]

   squares.append([table[index]])

There is no need for a ``return``. SNLite collects the names for you. If ``setup()`` reads an input, it sees the
value from the moment of loading and does not follow the slider afterwards.

**get_user_dict()** returns a dictionary that belongs to this one node. Whatever you
put in it is still there at the next update, and also after a reload:

.. code-block:: python

   """
   in  reach  s  d=2.0  n=2
   out verts  v
   out edges  s
   """
   memory = get_user_dict()
   trail = memory.setdefault('trail', [])

   t = len(trail) * 0.05
   trail.append((reach * np.sin(2.1 * t), reach * np.cos(1.7 * t), 0.02 * t))

   verts.append(trail)
   edges.append([(i, i + 1) for i in range(len(trail) - 1)])

Each update adds one point. Press play in Blender's timeline, and the line grows with
every frame.

.. image:: ../../../docs/assets/nodes/script/snlite_trail.png
  :target: ../../../docs/assets/nodes/script/snlite_trail.png

Call ``reset_user_dict()`` to start again. Neither kind of memory is saved with the file.
To keep results between sessions, store them on the node (``self['name']``) or write them
to disk.


More than one file
~~~~~~~~~~~~~~~~~~

When a script grows, move its functions to a second text in the same .blend and
load that as a module:

.. code-block:: python

   """
   in  size   s  d=1.0  n=2
   out verts  v
   include <my_shapes.py>
   """
   my_shapes = bpy.data.texts['my_shapes.py'].as_module()

   verts.append(my_shapes.square(size))

``include`` does not import anything by itself. It makes sure that ``my_shapes.py`` travels with the
node when you export the tree as JSON or to a gist. ``as_module()`` does the importing,
and reads the text again at each update, so your changes there are picked up.

The script itself is always stored in the node, so it is saved and exported with the
tree even if the original text is gone.


Speed: Numba
~~~~~~~~~~~~

NumPy is fast when all elements can be handled at once. Sometimes they cannot, because each
step needs the result of the one before it. Numba compiles that kind of loop to machine code.
It is optional, and you can install it from Sverchok's preferences, under **Extra Nodes**.

This script follows a single point through the Aizawa attractor:

.. code-block:: python

   """
   in  count  s  d=60000  n=2
   in  dt     s  d=0.01   n=2
   in  twist  s  d=3.5    n=2
   out verts  v
   out edges  s
   """
   from sverchok.utils.decorators_compilation import njit, numba_uncache

   @njit()
   def attractor_path(count, dt, twist):
       path = np.empty((count, 3))
       x, y, z = 0.1, 0.0, 0.0
       for i in range(count):
           dx = (z - 0.7) * x - twist * y
           dy = twist * x + (z - 0.7) * y
           dz = (0.6 + 0.95 * z - z**3 / 3
                 - (x * x + y * y) * (1 + 0.25 * z) + 0.1 * z * x**3)
           x, y, z = x + dt * dx, y + dt * dy, z + dt * dz
           path[i] = x, y, z
       return path

   verts.append(attractor_path(count, dt, twist).tolist())
   edges.append([(i, i + 1) for i in range(count - 1)])

.. image:: ../../../docs/assets/nodes/script/snlite_numba.png
  :target: ../../../docs/assets/nodes/script/snlite_numba.png

The first run takes a moment to compile, and later runs are fast. Without Numba,
Sverchok's ``njit`` leaves the function as it is, so the script still works, only slower.

- Compiled functions are remembered **by name**. After you edit one, call
  ``numba_uncache('attractor_path')`` once, or give it a new name. Otherwise the old
  version keeps running.
- Write ``@njit()`` with empty brackets. The option ``cache=True`` does not work here, because
  Numba needs a file on disk for it.


Fields, curves and surfaces
~~~~~~~~~~~~~~~~~~~~~~~~~~~

Outputs are not limited to meshes. Sverchok's curves, surfaces and fields are Python
objects, so a script can define a new kind and pass it on, and every node that takes a field
will take yours.

This scalar field is a gyroid, trimmed to a ball. The **Marching Cubes** node turns it into
a mesh. Set its **Value** to 0. Its **Bounds** input wants two opposite corners of the space
to search, and those can come from another small script:

.. code-block:: python

   """
   out bounds v
   """
   bounds = [[(-2.2, -2.2, -2.2), (2.2, 2.2, 2.2)]]

And the field itself:

.. code-block:: python

   """
   in  scale   s  d=3.0  n=2
   in  radius  s  d=2.0  n=2
   in  wall    s  d=0.4  n=2
   out field   SF
   """
   from sverchok.utils.field.scalar import SvScalarField

   class GyroidBall(SvScalarField):

       def evaluate_grid(self, xs, ys, zs):
           x, y, z = scale * xs, scale * ys, scale * zs
           gyroid = (np.sin(x) * np.cos(y)
                     + np.sin(y) * np.cos(z)
                     + np.sin(z) * np.cos(x))
           shell = np.abs(gyroid) - wall
           ball = np.sqrt(xs**2 + ys**2 + zs**2) - radius
           return np.maximum(shell, ball)

       def evaluate(self, x, y, z):
           return self.evaluate_grid(np.array([x]), np.array([y]), np.array([z]))[0]

   field.append(GyroidBall())

.. image:: ../../../docs/assets/nodes/script/snlite_gyroid.png
  :target: ../../../docs/assets/nodes/script/snlite_gyroid.png

A field needs both methods: ``evaluate`` for a single point, and ``evaluate_grid`` for
arrays of points. The base classes for the other types are in ``sverchok.utils.curve``,
``sverchok.utils.surface`` and ``sverchok.utils.field.vector``.


All of it together
~~~~~~~~~~~~~~~~~~

This last script uses most of this page: an enum, a button, memory between updates,
NumPy, Numba and a colour output. It simulates two chemicals that spread and react on a
grid, which is known as the Gray-Scott model. Every update moves it on by ``steps``.

.. code-block:: python

   """
   in  size    s  d=200   n=2
   in  steps   s  d=40    n=2
   in  relief  s  d=0.25  n=2
   enum = coral maze spots
   out verts   v
   out faces   s
   out colors  c
   """
   from sverchok.utils.decorators_compilation import njit

   FEED_KILL = {
       'coral': (0.0545, 0.062),
       'maze': (0.029, 0.057),
       'spots': (0.030, 0.062),
   }

   def restart(self, context):
       self.reset_user_dict()
       self.process_node(context)

   self.make_operator('restart')

   def ui(self, context, layout):
       layout.prop(self, 'custom_enum', expand=True)
       button = layout.operator('node.scriptlite_custom_callback', text='Restart')
       button.cb_name = 'restart'

   @njit()
   def gray_scott(a, b, feed, kill, steps):
       n = a.shape[0]
       for _ in range(steps):
           a0, b0 = a.copy(), b.copy()
           for i in range(n):
               up, dn = (i - 1) % n, (i + 1) % n
               for j in range(n):
                   lt, rt = (j - 1) % n, (j + 1) % n
                   spread_a = a0[up, j] + a0[dn, j] + a0[i, lt] + a0[i, rt] - 4 * a0[i, j]
                   spread_b = b0[up, j] + b0[dn, j] + b0[i, lt] + b0[i, rt] - 4 * b0[i, j]
                   reaction = a0[i, j] * b0[i, j] ** 2
                   a[i, j] += 0.2 * spread_a - reaction + feed * (1 - a0[i, j])
                   b[i, j] += 0.1 * spread_b + reaction - (kill + feed) * b0[i, j]

   def fresh_state(size):
       a, b = np.ones((size, size)), np.zeros((size, size))
       for row, col in np.random.default_rng(4).integers(0, size - 8, (25, 2)):
           a[row:row + 8, col:col + 8] = 0.5
           b[row:row + 8, col:col + 8] = 0.25
       return a, b

   # continue from the last update, or begin again if the size has changed
   memory = get_user_dict()
   if 'state' not in memory or memory['state'][0].shape[0] != size:
       memory['state'] = fresh_state(size)
   a, b = memory['state']

   feed, kill = FEED_KILL[self.custom_enum]
   gray_scott(a, b, feed, kill, steps)

   # the grid, lifted and coloured by the second chemical
   amount = np.clip(b.ravel() * 3, 0, 1)
   y, x = np.mgrid[0:size, 0:size] * 4.0 / size - 2.0
   verts.append(np.column_stack([x.ravel(), y.ravel(), relief * amount]).tolist())

   index = np.arange(size * size).reshape(size, size)
   quads = [index[:-1, :-1], index[:-1, 1:], index[1:, 1:], index[1:, :-1]]
   faces.append(np.stack(quads, axis=-1).reshape(-1, 4).tolist())

   low, high = np.array([0.05, 0.16, 0.20, 1.0]), np.array([1.0, 0.72, 0.38, 1.0])
   colors.append((low + (high - low) * amount[:, None]).tolist())

To see the colours, connect ``colors`` to **Vector Color** on Viewer Draw, then switch on
its options **Color per point** and **Polys Vertex Color**. Press play, and watch it grow.

.. image:: ../../../docs/assets/nodes/script/snlite_reaction_steps.png
  :target: ../../../docs/assets/nodes/script/snlite_reaction_steps.png

The whole script is about 70 lines. From here you can change the rules, send in a mask
from another node, or pass the result to any of Sverchok's other nodes.


Further reading
---------------

- The `original SNLite thread <https://github.com/nortikin/sverchok/issues/942>`_, with many
  examples and the reasoning behind the features.
- A `reaction diffusion script <https://github.com/nortikin/sverchok/issues/1734#issuecomment-313844934>`_
  that uses ``setup()``.
- `Reloading imported modules <https://github.com/nortikin/sverchok/issues/1570>`_, for
  classes that live outside the main script.
- A `script with two enums <https://github.com/nortikin/sverchok/pull/3455>`_.
- The ``pip_install_example.py`` template, for installing Python libraries from inside Blender.
