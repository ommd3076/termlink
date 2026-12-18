import type { Guide } from './model';

export const STACK_GUIDES: Guide[] = [
  {
    slug: 'share-node-express-project',
    title: 'How to share a Node.js Express project with Termlink',
    seoTitle: 'Share a Node.js Express project with one command',
    description:
      'Which files to share from a Node.js Express project, which to leave out, and the npm ci and npm start commands the recipient runs after the pull.',
    group: 'Stacks',
    answer:
      'Share the source files and package.json with package-lock.json, and leave out node_modules and any .env file. The recipient pulls the drop, runs npm ci in the folder, then starts the app with npm start. The lock file makes npm install the same dependency versions you tested with.',
    sections: [
      {
        heading: 'A typical Express layout',
        body: [
          {
            p: 'A small Express app usually has an entry file such as server.js or app.js, a routes folder, a views or public folder, and a package.json that names the start script. A common layout looks like this.',
          },
          {
            code: 'my-app/\n  package.json\n  package-lock.json\n  server.js\n  routes/\n    items.js\n  views/\n    index.ejs\n  public/\n    style.css\n  .env.example',
            label: 'Folder layout',
          },
          {
            p: 'The package.json must contain a start script, for example "start": "node server.js". Without it, npm start has nothing to run and the recipient has to guess the entry file.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: package.json, package-lock.json, the source folders, views, public assets that are text, and .env.example.',
              'Leave out: node_modules, which is large and specific to each machine, and .env, which holds secrets such as session keys and database passwords.',
              'Leave out: build output such as dist or coverage folders, and log files.',
              'Check the size: package-lock.json can be large. A guest drop holds 512 KB in total, so a lock file for a big dependency tree may not fit. Signed-in drops allow 2 MB.',
            ],
          },
          {
            p: 'Replace any real value in .env with a placeholder in .env.example, such as SESSION_SECRET=change-me, so the recipient knows which variables to set.',
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'After the pull, the recipient opens the folder and installs the exact dependencies from the lock file. Use npm ci rather than npm install, because npm ci fails if the lock file and package.json disagree, which tells you something is wrong.',
          },
          { code: 'npm ci\nnpm start', label: 'macOS and Linux, or PowerShell' },
          {
            p: 'If the sender shared the project in dynamic mode, the files are in a folder named after the code. Enter it first with cd <code>-files in the shell, or Set-Location <code>-files in PowerShell, and then run the commands.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing lock file: without package-lock.json, npm resolves newer versions and the app may behave differently. Include the file unless you have a reason not to.',
              'Line endings: a shell script saved with Windows CRLF line endings can fail on Linux with an error about a carriage return. Save such scripts with LF endings.',
              'Node version: install a current LTS release of Node.js before running npm ci. An old version can reject newer packages.',
              'Secrets: a session secret or database URL pasted into a shared file goes to everyone who has the code. Keep those values in .env on your side only.',
            ],
          },
        ],
      },
      {
        heading: 'Check the app after the install',
        body: [
          { p: 'After npm ci, start the app and open the main route in a browser. If the page loads but a form or API call fails, check the server log first, because missing environment variables are the most common cause. Express apps often read the port from an environment variable and fall back to 3000, so the log line that says the server is listening tells you which address to open.' },
          { p: 'Run npm ls --depth=0 once to confirm the top-level packages match package.json. A mismatch usually means the lock file and the manifest were edited by hand, and the fix is to regenerate the lock file on the sender machine, then create a new drop. Do not paste dependency versions into the README by hand, because they go stale quickly.' },
        ],
      },
      {
        heading: 'Keep the drop reviewable',
        body: [{ p: 'Before you create the drop, read the list of files the way the recipient will see it. Every file should have a clear reason to be there, and every reason should match a line in the README. Remove generated files such as coverage reports and compiled assets, because they make the drop harder to review and can hide a real change. A short, reviewable drop is also easier to pull into a second run if the first one fails halfway through.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Create the drop from the project folder without node_modules and .env. For a single-file change, paste the file in the paste tab. The recipient runs the PowerShell or shell command for the code, then the npm commands above.',
      },
      {
        code: 'irm {origin}/<code> | iex\nnpm ci\nnpm start',
        label: 'PowerShell, in the folder you want',
      },
    ],
    faqs: [
      {
        q: 'Should I send node_modules too?',
        a: 'No. node_modules is rebuilt by npm ci from package-lock.json. It is large, often contains platform-specific builds, and is not text in many cases, so it does not fit a text-only drop.',
      },
      {
        q: 'What if the project has no package-lock.json?',
        a: 'Run npm install once on your machine to create it, then include the new file. Without the lock file the recipient may install different versions than you tested.',
      },
      {
        q: 'Can I share the .env file so it works?',
        a: 'Avoid it. A drop can be read by anyone with the code, and .env usually holds secrets. Share .env.example with placeholder values and tell the recipient what to fill in.',
      },
    ],
    related: [
      'share-react-vite-project',
      'share-mongodb-mongoose-models',
      'share-files-to-powershell',
      'curl-file-sharing-from-terminal',
    ],
    howTo: {
      name: 'Share a Node.js Express project and run it',
      steps: [
        'Remove node_modules and .env from the folder, and keep package.json and package-lock.json.',
        'Create the drop and copy the pull command.',
        'Run the pull command in an empty folder on the recipient machine.',
        'Run npm ci, then npm start.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-react-vite-project',
    title: 'How to share a React and Vite project with Termlink',
    seoTitle: 'Share a React and Vite project with one command',
    description:
      'Share a React Vite project without node_modules or dist, then run npm ci and npm run dev on the other machine. Layout, files and pitfalls.',
    group: 'Stacks',
    answer:
      'Share the src folder, public folder, index.html, vite.config.js, package.json and package-lock.json. Leave out node_modules and dist. The recipient runs npm ci and then npm run dev to start the development server, or npm run build to make a production build.',
    sections: [
      {
        heading: 'A typical Vite React layout',
        body: [
          {
            p: 'A React project created with Vite keeps the entry HTML at the top, the source under src, and static files under public. Most of the code lives in src, and a few files at the top configure the build.',
          },
          {
            code: 'my-react-app/\n  index.html\n  package.json\n  package-lock.json\n  vite.config.js\n  public/\n    favicon.svg\n  src/\n    main.jsx\n    App.jsx\n    components/\n      Card.jsx\n    styles.css',
            label: 'Folder layout',
          },
          {
            p: 'The dev server and the build both read package.json for their scripts. A project without a dev script will not start with npm run dev, so check that the scripts section lists dev and build.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: index.html, package.json, package-lock.json, vite.config.js, src, and any text files in public.',
              'Leave out: node_modules, which npm ci rebuilds, and dist, which npm run build creates.',
              'Leave out: .env.local and any other env file with keys or URLs that belong to your account.',
              'Images: a PNG or JPG is binary, and Termlink accepts UTF-8 text only. Use an SVG, which is text, or leave the image out and note what goes there.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Install from the lock file, then start the development server. Vite prints a local address, usually http://localhost:5173, which you open in a browser.',
          },
          { code: 'npm ci\nnpm run dev', label: 'Development server' },
          { code: 'npm run build', label: 'Production build into dist' },
          {
            p: 'The build output in dist is not part of the source, so do not ask the sender to include it. The recipient creates it when needed.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Environment variables: Vite reads variables that start with VITE_ from the env files on the sender side. Describe the names in a .env.example file instead of sending the values.',
              'Case-sensitive imports: an import such as ./Card.jsx fails on Linux if the file is named card.jsx. Windows ignores case, so the mistake may only appear on the recipient machine.',
              'Line endings: a script in package.json that calls a shell file with CRLF endings can fail on macOS and Linux. Keep text files with LF endings where the project runs on those systems.',
              'Node version: use a current Node.js LTS release. Vite requires a recent Node version, and an old one fails with an error at startup.',
            ],
          },
        ],
      },
      {
        heading: 'Check the build output',
        body: [
          { p: 'Run npm run build once on the recipient machine and check that it finishes without errors. A build catches problems the dev server can hide, such as an unused import that becomes an error in the production configuration, or a file name whose case does not match the import. The build writes files to dist, which you can preview with npm run preview.' },
          { p: 'If the page works in development but breaks after the build, look at paths. A link that starts with a slash points to the root of the site, and a deployed app may serve from a subfolder. Set the base option in vite.config.js when the app is hosted somewhere other than the root, and keep that setting in the file you share.' },
        ],
      },
      {
        heading: 'Share environment variable names',
        body: [{ p: 'Vite exposes only variables whose names start with VITE_ to the browser code, which is a useful reminder of what a shared file can reveal. In the example file, list each variable name with a placeholder value and one line about what it controls. Do not include real API keys in the example, even for a public service, because a drop is readable by anyone who has its code. The recipient fills in their own value and keeps it in their local env file, which Git and the drop should both ignore.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project folder without node_modules and dist. Termlink keeps the folder paths, so src/components/Card.jsx arrives in the same place. A React project with many small files usually fits a guest drop, but check the total size against the 512 KB limit.',
      },
      {
        code: 'irm {origin}/<code> | iex\nnpm ci\nnpm run dev',
        label: 'PowerShell, then the project folder',
      },
    ],
    faqs: [
      {
        q: 'Why does the recipient see a blank page?',
        a: 'Often a file was missing from the drop, such as main.jsx or index.html, or the import path has the wrong case. Open the browser console and check the file name it names in the error.',
      },
      {
        q: 'Should I include the dist folder?',
        a: 'Not for a source share. dist is generated by npm run build. Share the source and the recipient builds it on their machine.',
      },
      {
        q: 'Can I share images with the project?',
        a: 'Termlink accepts UTF-8 text files only. Replace raster images with SVG files, which are text, or describe the image so the recipient can add it.',
      },
    ],
    related: [
      'share-node-express-project',
      'share-html-css-js-website',
      'share-files-to-powershell',
      'share-python-script-with-requirements',
    ],
    howTo: {
      name: 'Share a React Vite project and run it',
      steps: [
        'Remove node_modules and dist from the folder.',
        'Create the drop and copy the pull command.',
        'Pull into an empty folder on the recipient machine.',
        'Run npm ci, then npm run dev.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-python-script-with-requirements',
    title: 'How to share a Python script with requirements.txt',
    seoTitle: 'Share a Python script with requirements.txt',
    description:
      'Share a Python script and its requirements.txt with one pull. Leave out the venv folder, then create a virtual environment and install the packages.',
    group: 'Stacks',
    answer:
      'Share the .py files and requirements.txt, and leave out the .venv or venv folder and __pycache__. The recipient creates a virtual environment, installs the packages from requirements.txt with pip, and runs the script. Keeping the dependency list in the drop is what makes the script run on another machine.',
    sections: [
      {
        heading: 'A small Python project',
        body: [
          {
            p: 'A single script often needs a few third-party packages. The dependency list belongs in requirements.txt, one package per line, with a version when the script depends on one.',
          },
          {
            code: 'report-tool/\n  main.py\n  utils/\n    __init__.py\n    csv_helpers.py\n  requirements.txt\n  README.txt',
            label: 'Folder layout',
          },
          {
            code: 'requests==2.32.3\npandas>=2.2,<3',
            label: 'requirements.txt',
          },
          {
            p: 'Create requirements.txt by hand or with pip freeze. A freeze lists every package in the environment, including ones the script does not use, so trim it to the packages the code imports.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: the .py files, requirements.txt, and any text data files the script reads, within the size limits.',
              'Leave out: .venv or venv, which is tied to one computer and one Python install.',
              'Leave out: __pycache__ folders and .pyc files, which Python rebuilds automatically.',
              'Leave out: .env files with API keys, and any database file that holds real records.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Create a virtual environment in the project folder so the packages stay with the project. Activate it, install the requirements, and run the script.',
          },
          {
            code: 'python -m venv .venv\n.venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\npython main.py',
            label: 'PowerShell on Windows',
          },
          {
            code: 'python3 -m venv .venv\nsource .venv/bin/activate\npip install -r requirements.txt\npython3 main.py',
            label: 'macOS and Linux',
          },
          {
            p: 'If PowerShell blocks the activation script, the execution policy is the reason. The execution policy guide explains the setting. On macOS and Linux the activation line is the only step that differs.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Wrong Python: a script written for Python 3.12 may fail on 3.8 because of newer syntax. Say which version you tested in the README.',
              'Missing requirements.txt: the recipient gets import errors one at a time. Include the file, even when the list is short.',
              'Line endings: a requirements.txt saved with CRLF endings works on Windows and usually on Linux, but keep the file plain text with one package per line.',
              'Secrets in code: an API key written into the script is shared with everyone who has the code. Read it from an environment variable instead.',
            ],
          },
        ],
      },
      {
        heading: 'Test the script with sample input',
        body: [
          { p: 'Run the script once with a small sample input, and compare the output with the example in the README. Use a file you can read easily, so a wrong result is obvious. If the script reads a file that the drop does not include, the error names the file path, which tells you exactly what to add or what to describe.' },
          { p: 'Add a short test or a self-check at the bottom of the README so the recipient can confirm the install works before they use real data. A command such as python main.py --version or a one-line smoke test is enough, and it saves a round of messages when the first run fails for a reason the install did not catch.' },
        ],
      },
      {
        heading: 'Handle data files and paths',
        body: [{ p: 'Scripts that read data files often break on a second machine because the path was written for the sender\'s folder layout. Use paths relative to the script file, computed with the standard library\'s pathlib module, so the script finds its data whichever folder it runs from. Include a small sample data file in the drop when the real data is private, and say in the README what the sample contains and how it differs from the real file. A sample that matches the column names and types is enough to test the logic. Record the Python version you tested with in the README, and mention any package whose version matters, such as a library that changed its function names between major releases. When the recipient runs the script on a different version, the README tells them whether a mismatch is the likely cause, which saves time that would otherwise go to searching for a bug in the code.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Paste the script or drop the folder, leaving out the virtual environment. For a single script with a requirements file, two files are enough. The recipient runs the PowerShell or shell pull, then the install and run commands above.',
      },
      {
        code: 'irm {origin}/<code> | iex\npip install -r requirements.txt',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Should I share the venv folder so nothing needs installing?',
        a: 'No. A virtual environment contains paths and compiled files specific to one machine. Share requirements.txt and let the recipient create their own environment.',
      },
      {
        q: 'Does Termlink install the packages for me?',
        a: 'No. Termlink writes the files only. Installing packages is a separate step you run with pip, and it downloads code from the package index.',
      },
      {
        q: 'Why does pip install fail with a permission error?',
        a: 'Activate the virtual environment first. Installing into the system Python without one can need administrator rights and changes the global packages.',
      },
    ],
    related: [
      'share-flask-app',
      'share-django-project',
      'share-react-vite-project',
      'what-is-execution-policy',
    ],
    howTo: {
      name: 'Share a Python script with requirements and run it',
      steps: [
        'Remove the virtual environment folder and __pycache__ from the project.',
        'Create the drop with the script and requirements.txt.',
        'Pull the drop into a new folder.',
        'Create and activate a virtual environment, then run pip install -r requirements.txt.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-flask-app',
    title: 'How to share a Flask app with templates and static files',
    seoTitle: 'Share a Flask app with templates and static files',
    description:
      'Share a Flask app with its templates, static folder and requirements.txt. Leave out the instance database and the venv, then run it on the recipient side.',
    group: 'Stacks',
    answer:
      'Share app.py, the templates and static folders, and requirements.txt. Leave out the virtual environment, __pycache__, and the instance folder if it holds a local SQLite database. The recipient installs the requirements in a new virtual environment and runs the app with flask --app app run.',
    sections: [
      {
        heading: 'A typical Flask layout',
        body: [
          {
            p: 'Flask apps are small, and most of the structure follows a convention. Templates live in a templates folder, static assets such as CSS and JavaScript live in static, and the app object is created in app.py or in a package.',
          },
          {
            code: 'flask-notes/\n  app.py\n  requirements.txt\n  templates/\n    base.html\n    index.html\n  static/\n    style.css\n    app.js\n  instance/\n    notes.db',
            label: 'Folder layout',
          },
          {
            p: 'The instance folder is where Flask keeps configuration and local data by default. In this example notes.db holds your records, so it is the file to leave out.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: app.py or the package folder, templates, static text files, and requirements.txt.',
              'Leave out: instance/notes.db and other .db files. They are binary and contain data, not code.',
              'Leave out: .venv and __pycache__.',
              'Leave out: .env files and any SECRET_KEY written in plain text. Read the key from an environment variable.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Install Flask into a virtual environment, then start the development server. The app creates an empty database on first run if your code does so, otherwise run its setup command.',
          },
          {
            code: 'python -m venv .venv\n.venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\nflask --app app run',
            label: 'PowerShell on Windows',
          },
          {
            code: 'python3 -m venv .venv\nsource .venv/bin/activate\npip install -r requirements.txt\nflask --app app run',
            label: 'macOS and Linux',
          },
          {
            p: 'Flask prints an address, usually http://127.0.0.1:5000. Open it in a browser to check that the templates load.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing templates: a render_template call fails when the templates folder is not included. Check the folder name and its case.',
              'Static files: the browser loads /static/ URLs. A CSS file moved to another folder breaks the page silently.',
              'Debug mode: a development server with debug mode on shows a debugger. Do not run it on a public network, and do not send the debug setting as a secret.',
              'Database files: a SQLite file is binary and can hold real records. Share the schema or a setup script instead.',
            ],
          },
        ],
      },
      {
        heading: 'Check the database on the recipient side',
        body: [
          { p: 'If the app uses SQLite, the database file is created when the code opens it or when you run a setup command. Document which of those happens, so the recipient knows whether to expect a new empty file. A schema.sql file or a flask command that creates the tables gives the same result on every machine and does not depend on a binary file.' },
          { p: 'Keep the secret key out of the drop, and read it from an environment variable. A missing key usually causes a clear error at startup, and the README should name the variable and show a placeholder value. Reusing one secret across machines is not a risk for a local test, but a deployed copy must always use its own key.' },
        ],
      },
      {
        heading: 'Plan the static and template folders',
        body: [{ p: 'Flask looks for templates in a folder named templates next to the app, and for static files in a folder named static. If you move the app into a package, these folders move with it, and the Flask constructor arguments may need to change. Check the layout after you pull, by loading one page that uses a template and one that uses a stylesheet. A missing stylesheet is the easiest problem to miss, because the page still renders, only without its styles. Also check that the debug setting is off before the app is shared with anyone else. The debugger in development mode runs code from a browser request, so a debug server must never sit on a network that others can reach. Note the setting in the README as a clear warning, so the recipient knows to keep it on for local work only and to leave it off when they expose the app.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project without the instance folder and the virtual environment. The templates and static folders keep their paths, so the recipient gets the same layout. For a guest drop, check the total size stays under 512 KB.',
      },
      {
        code: 'irm {origin}/<code> | iex\npip install -r requirements.txt\nflask --app app run',
        label: 'PowerShell, after activating the environment',
      },
    ],
    faqs: [
      {
        q: 'How do I share the database schema without the data?',
        a: 'Write the table definitions into a schema.sql file or a small setup function, and leave out the .db file. The recipient creates an empty database from the schema.',
      },
      {
        q: 'Why does flask --app app run fail?',
        a: 'Check that the file is named app.py and that the activated environment has Flask installed. Run pip install -r requirements.txt again if the package list changed.',
      },
      {
        q: 'Can I share the app with a friend on another network?',
        a: 'The development server listens on your machine only by default. Sharing the code is one step, and exposing a running app to others is a separate decision with its own risks.',
      },
    ],
    related: [
      'share-python-script-with-requirements',
      'share-django-project',
      'share-sql-scripts',
      'share-config-files-and-dotfiles-safely',
    ],
    howTo: {
      name: 'Share a Flask app and run it',
      steps: [
        'Remove instance, .venv and __pycache__ from the project.',
        'Create the drop with the app files, templates and static folder.',
        'Pull into a new folder and create a virtual environment.',
        'Install the requirements and run flask --app app run.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-django-project',
    title: 'How to share a Django project without the database',
    seoTitle: 'Share a Django project without the database',
    description:
      'Share a Django project without db.sqlite3, media or collected static files. Set the secret key, run migrate, then runserver on the other machine.',
    group: 'Stacks',
    answer:
      'Share manage.py, the project and app folders, templates, requirements.txt, and a sample settings file if you have one. Leave out db.sqlite3, media uploads, staticfiles output and any settings file that holds the real SECRET_KEY. The recipient runs migrate to build their own database, then runserver.',
    sections: [
      {
        heading: 'A typical Django layout',
        body: [
          {
            p: 'A Django project has a manage.py at the top, a project folder that holds settings.py and urls.py, and one or more apps with models, views and migrations. Templates and static files may sit inside each app or in a shared folder.',
          },
          {
            code: 'shop/\n  manage.py\n  requirements.txt\n  shop/\n    settings.py\n    urls.py\n    wsgi.py\n  catalog/\n    models.py\n    views.py\n    migrations/\n    templates/\n  db.sqlite3',
            label: 'Folder layout',
          },
          {
            p: 'The migrations folder is part of the code and must be shared. Each file in it records a change to the database schema, so the recipient can recreate the tables.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: manage.py, the project and app folders, migrations, templates, requirements.txt, and text static files.',
              'Leave out: db.sqlite3, which contains real records and users.',
              'Leave out: media, the folder for uploaded files, and staticfiles, the output of collectstatic.',
              'Leave out: .env files and the real SECRET_KEY. Put a placeholder in a settings example and read the key from the environment in settings.py.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Create a virtual environment, install the requirements, set a secret key for the session, then create the database from the migrations and start the server.',
          },
          {
            code: 'python -m venv .venv\n.venv\\Scripts\\Activate.ps1\npip install -r requirements.txt\n$env:DJANGO_SECRET_KEY = "local-dev-only-change-me"\npython manage.py migrate\npython manage.py runserver',
            label: 'PowerShell on Windows',
          },
          {
            code: 'python3 -m venv .venv\nsource .venv/bin/activate\npip install -r requirements.txt\nexport DJANGO_SECRET_KEY="local-dev-only-change-me"\npython3 manage.py migrate\npython3 manage.py runserver',
            label: 'macOS and Linux',
          },
          {
            p: 'The migrate command creates db.sqlite3 on the recipient machine. It is empty at first, so add data through the app or a fixture file.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing migrations: if the migrations folder is left out, migrate does nothing and the tables do not exist. Share the folder even when it looks generated.',
              'Settings that read secrets: if settings.py needs an environment variable that the recipient does not set, the server stops at startup. Mention every variable in the README.',
              'Static files: with DEBUG on, Django serves static files; with DEBUG off it does not. Check the setting before you blame the code.',
              'Shared secrets: a SECRET_KEY sent with the code lets anyone forge sessions for a deployed copy. Use a new key on each machine.',
            ],
          },
        ],
      },
      {
        heading: 'Check the project with the built-in checks',
        body: [
          { p: 'Run python manage.py check after the migrations finish. The command reads the settings, the URL configuration and the installed apps, and it reports common mistakes such as a missing template directory or a wrong setting type. A clean result means the project is wired together correctly, even before you load a page.' },
          { p: 'If the project has tests, run python manage.py test as well. A failing test often points to an assumption about the data, such as a fixed user id, that differs on a fresh database. Fix the test to create its own data rather than depending on the sender\'s database, so the test passes on every machine.' },
        ],
      },
      {
        heading: 'Keep settings in one place',
        body: [{ p: 'A Django settings file that reads everything from the environment is easier to share than one with values written inside it. Put each setting that differs between machines behind an environment variable with a safe default, such as a local database path, and keep the real secret out of the file. Document the variables in the README in a short list. When the recipient sets one of them incorrectly, the settings file can raise a clear error at startup, which is quicker to fix than a failure on the first page load. Mention the Django version in requirements.txt in the README too, because a migration generated by one major version can fail on another. Note any third-party app that needs a system library, since the pip install fails on a machine without the library and the error names the missing component. A short list of those libraries saves a search when the install stops halfway.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project folder without db.sqlite3, media and staticfiles. A small Django project with templates usually fits a signed-in drop. Guest drops allow 512 KB in total, so large projects need a signed-in account or a smaller set of files.',
      },
      {
        code: 'irm {origin}/<code> | iex\npython manage.py migrate\npython manage.py runserver',
        label: 'PowerShell, after activating the environment',
      },
    ],
    faqs: [
      {
        q: 'Should I send the database so the data comes too?',
        a: 'Only if the data is test data you are willing to share with everyone who has the code. Real user records should never go in a drop. Use fixtures or a seed command instead.',
      },
      {
        q: 'Why does migrate say there is nothing to migrate?',
        a: 'Either the migrations folder is empty or missing, or the apps are not listed in INSTALLED_APPS. Check both before you rerun the command.',
      },
      {
        q: 'Do I need to run createsuperuser?',
        a: 'Only if you need the admin site. Create the user on the recipient machine with a password they choose. Do not share a password through a drop.',
      },
    ],
    related: [
      'share-flask-app',
      'share-python-script-with-requirements',
      'share-sql-scripts',
      'share-config-files-and-dotfiles-safely',
    ],
    howTo: {
      name: 'Share a Django project and create its database',
      steps: [
        'Remove db.sqlite3, media and staticfiles from the project.',
        'Create the drop with the project, apps, migrations and requirements.txt.',
        'Pull into a new folder, create a virtual environment and install the requirements.',
        'Run migrate and runserver.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-java-maven-project',
    title: 'How to share a Java Maven project with Termlink',
    seoTitle: 'Share a Java Maven project with one command',
    description:
      'Share a Java Maven project with pom.xml and the Maven wrapper, leaving out target and IDE folders. Build and test it on the other machine.',
    group: 'Stacks',
    answer:
      'Share pom.xml, the src folder, the Maven wrapper files if you use them, and a .gitignore if you have one. Leave out the target folder, class files and IDE settings. The recipient needs a JDK, then runs mvn package or the wrapper to build and test the project.',
    sections: [
      {
        heading: 'A typical Maven layout',
        body: [
          {
            p: 'Maven follows a standard folder structure. Source code goes under src/main/java, tests under src/test/java, and resources such as configuration files under src/main/resources. The pom.xml file at the top describes the project and its dependencies.',
          },
          {
            code: 'inventory-app/\n  pom.xml\n  mvnw\n  mvnw.cmd\n  .mvn/\n    wrapper/\n      maven-wrapper.properties\n  src/\n    main/\n      java/\n        com/example/inventory/App.java\n    test/\n      java/\n        com/example/inventory/AppTest.java',
            label: 'Folder layout',
          },
          {
            p: 'The Maven wrapper files let the recipient build without installing Maven. Include all three parts: mvnw, mvnw.cmd and the .mvn folder.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: pom.xml, src, the Maven wrapper files, and text resources.',
              'Leave out: target, the build output folder that Maven recreates.',
              'Leave out: .idea, .vscode settings and .classpath files, which belong to one editor on one machine.',
              'Leave out: compiled .class and .jar files. They are binary and the build makes them again.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'A JDK is required. Check the version the pom.xml targets, then run the build and tests. The wrapper downloads the Maven version named in maven-wrapper.properties the first time.',
          },
          {
            code: '.\\mvnw.cmd package',
            label: 'PowerShell on Windows',
          },
          {
            code: './mvnw package',
            label: 'macOS and Linux',
          },
          {
            p: 'If the project has no wrapper, install Maven and run mvn package. The jar appears in target. Run it with java -jar only when the pom configures an executable jar.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Wrong Java version: a project compiled for a newer release fails on an older JDK with an unsupported class file version error. Check the release setting in pom.xml.',
              'Missing wrapper files: mvnw needs execute permission on macOS and Linux. A file copied without it fails with a permission error. Run chmod +x mvnw once.',
              'Package names: the folder under src/main/java must match the package line in each file. Moving a file without changing its package breaks the build.',
              'Dependencies from the network: the first build downloads libraries. A machine behind a proxy may need Maven settings.',
            ],
          },
        ],
      },
      {
        heading: 'Check the build',
        body: [{ p: 'After the build, confirm the result before you rely on it. Run the tests, then look at the output folder. A successful run prints BUILD SUCCESS at the end of the log, and the test report lists each test class with its pass or fail count. If a test fails, read the first failure, because later failures are often a knock-on effect of the first one. A common cause on a second machine is a test that reads a file path written for the sender\'s computer, so check any path in the test code and make it relative to the project folder.' }],
      },
      {
        heading: 'Run the tests and check the output',
        body: [
          { p: 'After the build, run the tests and read the report in target/surefire-reports. A passing build with no tests tells you little, so check the number of tests that ran. A test that reads a file by an absolute path from the sender computer fails on the recipient machine, so relative paths are safer.' },
          { p: 'Keep the Java version in pom.xml and in the README in step. When the recipient has a newer JDK than the project targets, the build usually still works, but an older JDK fails on the first newer feature. Name the minimum version in the README so the failure is obvious.' },
        ],
      },
      {
        heading: 'Check dependency downloads',
        body: [{ p: 'The first Maven build downloads every dependency listed in pom.xml from a repository, which needs a working network connection. On a machine behind a proxy, the build fails with a message about an unresolved dependency, and the fix is in the Maven settings file, not in the project. Keep the pom.xml simple, avoid repository URLs that are not public, and list any extra repository in the README. A dependency that is no longer published breaks every new build, so pin versions rather than using a range.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project folder without target and IDE folders. Java projects have many small files, so count them against the 50-file limit for signed-in drops and the 20-file limit for guest drops. Termlink keeps the folder paths, so the package layout is preserved.',
      },
      {
        code: 'irm {origin}/<code> | iex\n.\\mvnw.cmd package',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Do I need Maven installed if I use the wrapper?',
        a: 'No. The wrapper downloads Maven for the project. You still need a JDK, because the compiler is part of the JDK.',
      },
      {
        q: 'Should I share the jar instead of the source?',
        a: 'Share the source for a code review or a class exercise, so the recipient can read it. A jar is binary, and Termlink does not accept it.',
      },
      {
        q: 'What does the release setting in pom.xml mean?',
        a: 'It sets the Java language version the compiler targets. The recipient needs a JDK at least that new, so a mismatch is the first thing to check when the build fails.',
      },
    ],
    related: [
      'share-spring-boot-project',
      'share-c-cpp-program',
      'share-go-module',
      'share-files-to-powershell',
    ],
    howTo: {
      name: 'Share a Maven project and build it',
      steps: [
        'Remove the target folder and IDE settings from the project.',
        'Create the drop with pom.xml, src and the wrapper files.',
        'Pull into a new folder on the recipient machine with a JDK installed.',
        'Run the wrapper with the package goal.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-spring-boot-project',
    title: 'How to share a Spring Boot project with Termlink',
    seoTitle: 'Share a Spring Boot project with one command',
    description:
      'Share a Spring Boot project without target, secrets or local data, then start it with mvnw spring-boot:run. Layout, commands and common pitfalls.',
    group: 'Stacks',
    answer:
      'Share pom.xml, the Maven wrapper files, src/main/java, src/main/resources with an application.properties.example file, and src/test. Leave out target, any local application properties that hold passwords, and H2 or other local data files. The recipient runs the wrapper with spring-boot:run to start the app.',
    sections: [
      {
        heading: 'A typical Spring Boot layout',
        body: [
          {
            p: 'A Spring Boot project is a Maven or Gradle project with a main class that starts the application. Configuration lives in src/main/resources, usually in application.properties or application.yml. Controllers, services and repositories sit in packages under src/main/java.',
          },
          {
            code: 'tasks-api/\n  pom.xml\n  mvnw\n  mvnw.cmd\n  .mvn/\n  src/\n    main/\n      java/\n        com/example/tasks/TasksApplication.java\n        com/example/tasks/TaskController.java\n      resources/\n        application.properties.example\n    test/\n      java/',
            label: 'Folder layout',
          },
          {
            p: 'The main class carries the @SpringBootApplication annotation. Spring finds the controllers and services from that package downward, so keep them under the same root package.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: pom.xml, the wrapper files, source, test code, and application.properties.example with placeholder values.',
              'Leave out: target, which holds compiled classes and the jar.',
              'Leave out: application.properties or application-local.properties when they hold database passwords, API keys or a real server address.',
              'Leave out: local data files such as an H2 database under data or any sqlite file. They are binary or hold data you do not want to share.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Copy application.properties.example to application.properties and fill in the values for the recipient machine. Then start the app with the Spring Boot plugin.',
          },
          {
            code: 'Copy-Item src\\main\\resources\\application.properties.example src\\main\\resources\\application.properties\n.\\mvnw.cmd spring-boot:run',
            label: 'PowerShell on Windows',
          },
          {
            code: 'cp src/main/resources/application.properties.example src/main/resources/application.properties\n./mvnw spring-boot:run',
            label: 'macOS and Linux',
          },
          {
            p: 'When the log shows Tomcat started on port 8080, open http://localhost:8080 in a browser or call an endpoint with curl.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing properties: if a required property is not set, the application fails at startup with a message that names it. The example file lists the keys so the recipient can fill them in.',
              'Port in use: another program may already listen on 8080. Change server.port in the local properties file.',
              'Java version: Spring Boot releases need a specific minimum JDK. Check the version in pom.xml and the README.',
              'Line endings in the wrapper: mvnw saved with CRLF endings fails on macOS and Linux. Use LF for that file.',
            ],
          },
        ],
      },
      {
        heading: 'Check that the app is running',
        body: [{ p: 'Start with one request you can predict. Call the health endpoint or a simple list endpoint with curl or a browser, and compare the answer with what the README says it should return. Then check the log for warnings about missing properties or database connections, because those warnings often appear before a failure. If the app stops on startup, the error message names the property or bean that failed, so fix that setting in the local properties file and start the app again.' }],
      },
      {
        heading: 'Check the health endpoint',
        body: [
          { p: 'Spring Boot apps with the actuator dependency expose a health endpoint at /actuator/health. Calling it after startup gives a quick signal that the database connection and the other components are ready. If the endpoint is not present, call one of the controllers from the README, which serves the same purpose for a small project.' },
          { p: 'Before you share, check that the example properties file lists every key the code reads. A key that is read but not documented causes a startup failure that the recipient must trace back to the source. A short table in the README, with the key, its purpose and a placeholder value, prevents most of those trips.' },
        ],
      },
      {
        heading: 'Use profiles for local settings',
        body: [{ p: 'Spring Boot profiles let one project run with different settings, such as a local profile for the recipient machine and a test profile for the tests. A file named application-local.properties is read only when the local profile is active, which makes it a clean place for machine-specific values. Share the example version of that file, and tell the recipient to activate the profile with the command in the README. The profile name in the command should match the file name exactly.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Keep the example properties file in the drop and leave the real one out. The recipient creates the local file and fills in the values, then runs the wrapper. Check the file count against the drop limit, since Spring projects often have many small classes.',
      },
      {
        code: 'irm {origin}/<code> | iex\n.\\mvnw.cmd spring-boot:run',
        label: 'PowerShell, after the properties file is in place',
      },
    ],
    faqs: [
      {
        q: 'Why does spring-boot:run fail with a class not found error?',
        a: 'A file in src/main/java is missing or in the wrong package folder. Compare the package line at the top of each file with its folder path.',
      },
      {
        q: 'Can I send a working database password in the example file?',
        a: 'No. Anyone with the code can read the drop. Put a placeholder such as change-me in the example and let the recipient set the real value.',
      },
      {
        q: 'Do I need Maven installed?',
        a: 'No, if you share the wrapper files. The wrapper downloads Maven. You still need a JDK that matches the version in pom.xml.',
      },
    ],
    related: [
      'share-java-maven-project',
      'share-config-files-and-dotfiles-safely',
      'share-mongodb-mongoose-models',
      'share-sql-scripts',
    ],
    howTo: {
      name: 'Share a Spring Boot project and start it',
      steps: [
        'Remove target and any local properties file with secrets from the project.',
        'Create the drop with the source, pom.xml, wrapper files and the properties example.',
        'Pull into a new folder and copy the example properties to the real file.',
        'Fill in the values and run the wrapper with spring-boot:run.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-c-cpp-program',
    title: 'How to share a C or C++ program with a build file',
    seoTitle: 'Share a C or C++ program with a build file',
    description:
      'Share C or C++ source with a Makefile or CMakeLists.txt, leave out build output and binaries, then compile it on the other machine with one command.',
    group: 'Stacks',
    answer:
      'Share the source files, headers and the build file, either a Makefile or a CMakeLists.txt. Leave out object files, executables and the build folder. The recipient needs a compiler, then runs make or cmake --build to produce the program from the source.',
    sections: [
      {
        heading: 'A typical C or C++ layout',
        body: [
          {
            p: 'A small C or C++ program separates headers, which declare functions, from source files, which define them. A build file lists the sources and the compiler flags, so the same command works on every machine.',
          },
          {
            code: 'calc/\n  Makefile\n  src/\n    main.c\n    parser.c\n  include/\n    parser.h\n  README.md',
            label: 'Folder layout',
          },
          {
            p: 'For CMake, replace the Makefile with CMakeLists.txt at the top. The file describes the same sources and targets, and CMake generates the build files from it.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: .c, .cpp, .h, .hpp files, the build file, and a README with the compiler you tested.',
              'Leave out: build folders, object files ending in .o or .obj, and executables such as calc or calc.exe.',
              'Leave out: editor project files that point to paths on your machine.',
              'Note: executables are binary, so Termlink does not carry them. The recipient builds the program from the source.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'On macOS and Linux, make calls the compiler named in the Makefile, usually gcc or clang. On Windows, the usual choices are MSVC from Visual Studio or MinGW-w64 from MSYS2. Pick one toolchain, and use it consistently.',
          },
          { code: 'make', label: 'macOS and Linux with a Makefile' },
          {
            code: 'cmake -S . -B build\ncmake --build build',
            label: 'CMake on any system',
          },
          {
            code: '.\\build\\Debug\\calc.exe',
            label: 'Run the Windows build with Visual Studio CMake (the path varies by generator)',
          },
          {
            p: 'After the build, run the program from the build folder. The exact output path depends on the build file, so read the last lines of the build log.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing compiler: the make command fails with command not found. Install the compiler first.',
              'Line endings in the Makefile: recipe lines must start with a tab. Editors that convert tabs to spaces break the build with a missing separator error.',
              'Windows line endings: a shell script with CRLF endings fails on Linux. Keep scripts LF on those systems.',
              'Platform APIs: a program that calls a Windows-only function does not build on Linux. Note the platform in the README.',
            ],
          },
        ],
      },
      {
        heading: 'Run the program with a test input',
        body: [
          { p: 'After the build, run the program with a small input file and compare the output with the expected result in the README. A test input in the drop, such as input.txt, lets the recipient confirm the build in one command. Keep the file text-only, which matches the drop rules.' },
          { p: 'Build with warnings turned on, using -Wall -Wextra with gcc or clang, or the equivalent for MSVC. Warnings often flag the same mistakes on every machine, and fixing them before you share the code avoids the situation where a program builds on your machine and misbehaves on theirs because of an uninitialized variable.' },
        ],
      },
      {
        heading: 'Keep platform code separate',
        body: [{ p: 'A program that uses platform-specific calls is easier to share when those calls sit in their own files. A file for Windows and a file for POSIX systems, selected by the build file, keeps the rest of the code portable. The build file then decides which file to compile for each platform, and the README names the compiler and the flags for each one. This layout makes the difference between platforms visible instead of hidden in preprocessor blocks that nobody reads. Mention the C or C++ standard you compiled against, such as C11 or C++17, in the build file and in the README. A compiler that defaults to an older standard rejects code that uses newer features, and the error message does not always name the standard. Setting the standard explicitly in the build file removes that guessing from the recipient\'s first build. Note in the README whether the program uses threads or only one thread, since a build flag for threading is easy to forget on a second machine.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the source, headers and the build file, leaving out the build folder and objects. The folder paths are kept, so src and include stay in the same relation. A small program fits a guest drop easily.',
      },
      {
        code: 'irm {origin}/<code> | iex\nmake',
        label: 'PowerShell, then make on a machine with a compiler',
      },
    ],
    faqs: [
      {
        q: 'Can I share the compiled program so the recipient can just run it?',
        a: 'Not with Termlink. Executables are binary files, and the drop accepts UTF-8 text only. Share the source and let the recipient compile it.',
      },
      {
        q: 'Should I choose Makefile or CMake?',
        a: 'Use the one your project already uses. A Makefile is simpler for a few files. CMake handles more platforms and IDEs.',
      },
      {
        q: 'Why does the build fail with a missing header?',
        a: 'The header is missing from the drop, or the include path in the build file does not point to its folder. Compare the path in the error with the folders you sent.',
      },
    ],
    related: [
      'share-rust-cargo-project',
      'share-go-module',
      'what-is-crlf-vs-lf',
      'share-java-maven-project',
    ],
    howTo: {
      name: 'Share a C or C++ program and build it',
      steps: [
        'Remove the build folder and object files from the project.',
        'Create the drop with the source, headers and build file.',
        'Pull into a new folder on a machine with a compiler installed.',
        'Run make, or cmake -S . -B build followed by cmake --build build.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-go-module',
    title: 'How to share a Go module with go.mod and go.sum',
    seoTitle: 'Share a Go module with go.mod and go.sum',
    description:
      'Share a Go module with go.mod and go.sum, leave out the bin folder and vendored output, then run go run or go build on the recipient side.',
    group: 'Stacks',
    answer:
      'Share go.mod, go.sum and the .go source files in their package folders. Leave out compiled binaries and the bin folder. The recipient needs the Go toolchain, then runs go run . or go build . in the module folder. go.sum keeps the dependency checksums that go build verifies.',
    sections: [
      {
        heading: 'A typical Go module layout',
        body: [
          {
            p: 'A Go module is a folder with a go.mod file at the top. Each folder beneath it with .go files is a package. The module path in go.mod is the name other code imports.',
          },
          {
            code: 'linkcheck/\n  go.mod\n  go.sum\n  main.go\n  internal/\n    fetch/\n      fetch.go\n      fetch_test.go\n  README.md',
            label: 'Folder layout',
          },
          {
            p: 'The module line in go.mod looks like module example.com/linkcheck. Imports inside the project use that path, for example example.com/linkcheck/internal/fetch.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: go.mod, go.sum, every .go file, and text documentation.',
              'Leave out: bin and any compiled executable, which are binary.',
              'Leave out: a vendor folder if you keep one. It can be large and the recipient can fetch the modules with go mod download.',
              'Keep go.sum. It records the checksum of each dependency, and go build refuses a module whose checksum does not match.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Check the Go version in go.mod, install a Go toolchain at least that new, then run the program. The first build downloads dependencies, so the machine needs a network connection.',
          },
          {
            code: 'go mod download\ngo run .',
            label: 'PowerShell, macOS and Linux',
          },
          {
            code: 'go build -o linkcheck.exe .',
            label: 'Windows build to an executable',
          },
          {
            code: 'go build -o linkcheck .',
            label: 'macOS and Linux build to an executable',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing go.sum: go build may add entries to a new go.sum, so the checksums can differ from yours. Share the file you tested with.',
              'Module path mismatch: imports that use a different module path fail with a message about the module not being in the build. Keep the path in go.mod matched to the imports.',
              'Case of file names: Go package names and paths are case-sensitive on Linux, so a folder named Fetch and an import of fetch fail there.',
              'Line endings: Go accepts CRLF, but tools that run on the folder may not. Keep the files LF where possible.',
            ],
          },
        ],
      },
      {
        heading: 'Check the build',
        body: [{ p: 'After the first successful build, run go vet and the tests, so the recipient sees the same result you saw. go vet reports suspicious code without running it, and go test runs the test files in each package. A failing test usually names the file and line, which tells you whether the problem is in the code or in a file that was left out of the drop. Compare the list of packages with the folders you sent, since a missing package folder is the most common reason for an import error.' }],
      },
      {
        heading: 'Run the tests and format check',
        body: [
          { p: 'Run go test ./... from the module folder to execute every test in every package. A failing test that depends on a file outside the module points to a path that was not included in the drop. Go tests run in the package folder, so relative paths inside the test code are the safe choice.' },
          { p: 'Run gofmt -l . to list files that are not formatted. An empty output means the formatting matches the standard. Sharing formatted code reduces noise in later diffs, and it helps the recipient see the real changes when they make their own edits.' },
        ],
      },
      {
        heading: 'Keep the module path stable',
        body: [{ p: 'The module path in go.mod is the name every import uses, and changing it later breaks every file that imports the old name. Choose a path that matches where the code will live, such as a repository address, even if the code is only shared for now. When you move the code to a new address, update the module line and run go mod tidy so the import paths and the lock file agree. A stable path also makes later sharing easier, because the recipient sees the same imports you do.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the module folder without bin. Keep the folder paths, because Go imports depend on them. A typical module fits a guest drop, and go mod download runs on the recipient side when they build.',
      },
      {
        code: 'irm {origin}/<code> | iex\ngo run .',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Do I need to share the vendor folder?',
        a: 'Usually not. go mod download fetches the modules listed in go.mod and go.sum. Share vendor only if the project needs an offline build.',
      },
      {
        q: 'Why does go run say no go.mod file found?',
        a: 'The command was run outside the module folder. Change into the folder that contains go.mod, then run the command again.',
      },
      {
        q: 'Can I share a single .go file?',
        a: 'Yes, as long as it does not import packages from the module. A single file that uses only the standard library runs with go run filename.go.',
      },
    ],
    related: [
      'share-rust-cargo-project',
      'share-c-cpp-program',
      'share-php-project',
      'share-files-to-powershell',
    ],
    howTo: {
      name: 'Share a Go module and run it',
      steps: [
        'Remove bin and any compiled files from the module.',
        'Create the drop with go.mod, go.sum and the source folders.',
        'Pull into a new folder with the Go toolchain installed.',
        'Run go mod download, then go run .',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-rust-cargo-project',
    title: 'How to share a Rust Cargo project with Cargo.lock',
    seoTitle: 'Share a Rust Cargo project with Cargo.lock',
    description:
      'Share a Rust Cargo project with Cargo.toml and Cargo.lock, leave out the target folder, then build and run it with cargo on the recipient side.',
    group: 'Stacks',
    answer:
      'Share Cargo.toml, Cargo.lock, the src folder and any tests or examples. Leave out the target folder, which holds compiled output and can be very large. The recipient installs Rust with rustup, then runs cargo run in the project folder. Keeping Cargo.lock pins the dependency versions for a program.',
    sections: [
      {
        heading: 'A typical Cargo layout',
        body: [
          {
            p: 'A Cargo project has a Cargo.toml with the package name, edition and dependencies, plus a src folder. A binary crate has src/main.rs, and a library crate has src/lib.rs. Cargo creates the target folder when it builds.',
          },
          {
            code: 'tidy-notes/\n  Cargo.toml\n  Cargo.lock\n  src/\n    main.rs\n    store.rs\n  tests/\n    store_test.rs',
            label: 'Folder layout',
          },
          {
            p: 'Cargo.lock is generated by Cargo. Keep it with a program, which is what most binary projects do. A library crate is often shared without a lock file, but for a program that runs on the recipient machine, include it.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: Cargo.toml, Cargo.lock, src, tests, examples, and text files such as a README.',
              'Leave out: the target folder. It can grow to gigabytes and contains compiled files.',
              'Leave out: .cargo/config.toml files that point to paths or tokens on your machine.',
              'Leave out: any registry token. Cargo stores credentials outside the project, but a stray config file can contain one.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Install Rust with rustup from the official installer, then build and run the project. Cargo downloads the crates listed in Cargo.lock the first time.',
          },
          { code: 'cargo run', label: 'Build and run the program' },
          { code: 'cargo test', label: 'Run the tests' },
          {
            p: 'When the build succeeds, the binary is in target/debug. Use cargo run --release for an optimized build, which goes to target/release.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Old toolchain: a crate that uses a newer edition or language feature fails on an old compiler. Run rustup update, then build again.',
              'Missing Cargo.lock: without it, Cargo chooses the newest compatible versions. A build can then break in a way that the sender did not see.',
              'Platform code: a crate that depends on a system library needs that library installed. The error names the missing component, so read the first error line.',
              'Line endings: Cargo does not care, but a shell script in the project might. Keep such scripts LF.',
            ],
          },
        ],
      },
      {
        heading: 'Check the result',
        body: [{ p: 'Run cargo build and then cargo test to confirm the project compiles on the recipient machine. Cargo prints each crate it compiles, and a warning does not stop the build, so read the warnings as well as the errors. A failed test lists its name and the assertion that failed. If the build works but cargo run prints nothing, check whether the program reads its input from a file or from the command line, because the program may be waiting for an argument you have not provided.' }],
      },
      {
        heading: 'Check the lints and the tests',
        body: [
          { p: 'Run cargo clippy after the build to see common mistakes that the compiler does not report. Clippy is part of the standard toolchain, and its output names the line and the reason. Fixing the reported lines before you share the project makes the first build on the recipient side cleaner.' },
          { p: 'If the project uses features, document them in the README and in Cargo.toml. A command such as cargo run --features demo tells the recipient which optional code to enable. A missing feature flag is a common reason for a run that compiles but does nothing visible.' },
        ],
      },
      {
        heading: 'Keep the workspace small',
        body: [{ p: 'A Cargo workspace with many crates is hard to share in one drop, because each crate has its own manifest and the paths between them must stay correct. For a classroom or a workshop, a single crate with a few modules is clearer than a workspace. If you do share a workspace, include the root Cargo.toml and every member\'s manifest, and check that the member list matches the folders you sent. A missing member is reported only when the recipient runs a command that touches it.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project folder without target. Cargo projects are usually small in text size, and Cargo.lock adds a few kilobytes. Check the total against the drop limit before you create it.',
      },
      {
        code: 'irm {origin}/<code> | iex\ncargo run',
        label: 'PowerShell, after rustup is installed',
      },
    ],
    faqs: [
      {
        q: 'Should I share Cargo.lock?',
        a: 'Yes, for a program. It pins the exact dependency versions, so the recipient builds what you tested. Library crates are a different case.',
      },
      {
        q: 'Why is the target folder so large?',
        a: 'It holds compiled code and intermediate files for every dependency. Cargo rebuilds it, so leave it out of the drop.',
      },
      {
        q: 'Can I run cargo without installing Rust?',
        a: 'No. Cargo is part of the Rust toolchain. Install it with rustup, which is the usual method for each operating system.',
      },
    ],
    related: [
      'share-go-module',
      'share-c-cpp-program',
      'share-config-files-and-dotfiles-safely',
      'share-files-to-powershell',
    ],
    howTo: {
      name: 'Share a Rust Cargo project and run it',
      steps: [
        'Remove the target folder from the project.',
        'Create the drop with Cargo.toml, Cargo.lock and the source folders.',
        'Pull into a new folder and install Rust with rustup.',
        'Run cargo run in the project folder.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-php-project',
    title: 'How to share a PHP project with Composer',
    seoTitle: 'Share a PHP project with Composer files',
    description:
      'Share a PHP project with composer.json and composer.lock, leave out vendor and .env, then run composer install and the built-in PHP server.',
    group: 'Stacks',
    answer:
      'Share composer.json, composer.lock, the public folder with index.php, the src or app folders and the config files without secrets. Leave out vendor and any .env file. The recipient runs composer install, then starts the built-in server with php -S localhost:8000 -t public.',
    sections: [
      {
        heading: 'A typical PHP layout',
        body: [
          {
            p: 'A modern PHP project keeps only public files under a public folder, so the web server never serves the source. Dependencies come from Composer, which writes them to vendor. The project itself is in src or app.',
          },
          {
            code: 'guestbook/\n  composer.json\n  composer.lock\n  public/\n    index.php\n    style.css\n  src/\n    Entry.php\n    Storage.php\n  config/\n    app.php\n  .env.example',
            label: 'Folder layout',
          },
          {
            p: 'The composer.json file declares an autoload section, which tells Composer how to load your classes. Keep that section in the file you share.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: composer.json, composer.lock, public, src, config without secrets, and .env.example.',
              'Leave out: vendor, which Composer rebuilds from the lock file.',
              'Leave out: .env, which holds database passwords and keys.',
              'Leave out: storage and log folders, and any SQLite or other database file with real records.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Install PHP and Composer, then install the dependencies from the lock file and start the built-in server. The server serves the public folder as the document root.',
          },
          {
            code: 'composer install\ncopy .env.example .env\nphp -S localhost:8000 -t public',
            label: 'PowerShell on Windows',
          },
          {
            code: 'composer install\ncp .env.example .env\nphp -S localhost:8000 -t public',
            label: 'macOS and Linux',
          },
          {
            p: 'Open http://localhost:8000 in a browser. The built-in server is for development. Use a real web server for anything public.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Missing PHP extension: a project that uses PDO or another extension fails with a class not found error. Enable the extension in php.ini.',
              'Wrong PHP version: check the php requirement in composer.json. Composer reports it at install time.',
              'Document root: if the server points to the project folder instead of public, the source files become reachable through the browser. Always serve the public folder.',
              'Secrets in config: a database password written into config/app.php is shared with everyone who has the code. Read it from .env.',
            ],
          },
        ],
      },
      {
        heading: 'Check the pages',
        body: [{ p: 'Open the home page and one form or API route, then check the server output in the terminal where php -S is running. The built-in server prints each request with its status code, so a 404 shows a wrong URL and a 500 shows an error in the code or a missing extension. If the page is blank, turn on error display in your local php.ini only on the recipient machine, and turn it off again before the app runs anywhere else.' }],
      },
      {
        heading: 'Check the routes and the extensions',
        body: [
          { p: 'Load each route the README lists, and check the status code in the server log. A 404 means the route file or the web server rewrite rule is missing, and a 500 points to code or a missing extension. The built-in server does not read .htaccess files, so a rewrite rule that works on a shared host can fail locally.' },
          { p: 'Run composer validate once before you share the project. It checks composer.json for syntax and for lock file mismatches, which are the errors a recipient hits first. A clean result means the autoload section and the dependency list agree with each other.' },
        ],
      },
      {
        heading: 'Keep the database settings out of the code',
        body: [{ p: 'A PHP config file that reads the database credentials from the environment is safer to share than one with the values written in. Use getenv or the $_ENV array with a default for local development, and document each variable in the README. The example file then lists the variables with placeholder values, and the recipient copies it to .env or sets the variables in their shell. This keeps the code identical for every machine and the secrets on one machine only. Note the PHP extensions the project needs in the README, such as pdo_sqlite or mbstring, and show the command that lists the installed extensions. A missing extension is one of the most common causes of a blank page in a PHP project, and a short check before the first run turns a confusing error into a quick fix.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the project without vendor and .env. Keep the public folder and the source, and check that the lock file fits the size limit. A small PHP project fits a guest drop, while a project with many dependencies is better sent as a signed-in drop.',
      },
      {
        code: 'irm {origin}/<code> | iex\ncomposer install\nphp -S localhost:8000 -t public',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Why do I need composer.lock?',
        a: 'It pins the exact package versions, so composer install gives the recipient the same dependencies you tested with. Share it for an application.',
      },
      {
        q: 'Can I run the project with php index.php instead?',
        a: 'Not for a web app that uses the public folder. Use php -S with -t public, which matches how the app expects to be served.',
      },
      {
        q: 'Does Composer need a network connection?',
        a: 'Yes, the first time, to download packages. After vendor exists, the project runs without it.',
      },
    ],
    related: [
      'share-html-css-js-website',
      'share-sql-scripts',
      'share-config-files-and-dotfiles-safely',
      'share-node-express-project',
    ],
    howTo: {
      name: 'Share a PHP project and run it with Composer',
      steps: [
        'Remove vendor and .env from the project.',
        'Create the drop with composer.json, composer.lock, public and src.',
        'Pull into a new folder, run composer install, and copy .env.example to .env.',
        'Start the server with php -S localhost:8000 -t public.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-html-css-js-website',
    title: 'How to share a static HTML, CSS and JS website',
    seoTitle: 'Share a static HTML, CSS and JS website',
    description:
      'Share a static HTML, CSS and JavaScript website with one pull. Avoid binary images, then open index.html or run a local server on the other machine.',
    group: 'Stacks',
    answer:
      'Share index.html, the css and js folders, and any text content such as Markdown or JSON. Images such as PNG and JPG are binary and do not fit a text-only drop, so replace them with SVG or leave them out. The recipient opens index.html in a browser, or runs python -m http.server for a local address.',
    sections: [
      {
        heading: 'A typical static site layout',
        body: [
          {
            p: 'A static site is a set of files the browser reads directly. The home page is index.html, the styles live in a css folder, and the scripts live in a js folder. Links between pages use relative paths.',
          },
          {
            code: 'portfolio/\n  index.html\n  about.html\n  css/\n    style.css\n  js/\n    main.js\n  icons/\n    logo.svg',
            label: 'Folder layout',
          },
          {
            p: 'Relative paths such as css/style.css depend on the folder structure. Termlink keeps the paths, so the page layout the sender tested is the one the recipient gets.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: HTML, CSS, JavaScript, SVG, Markdown, JSON and other text files.',
              'Images: PNG, JPG, GIF, WEBP and PDF files are binary. Termlink accepts text only, so they are left out. Replace them with SVG where you can.',
              'Fonts: font files are binary. Link a font from a text stylesheet, or fall back to a system font.',
              'Leave out: .DS_Store, editor folders and any build output the site generates.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'The simplest check is to open index.html in a browser. Some features, such as fetching a JSON file, need a local server because browsers block them from file:// pages.',
          },
          {
            code: 'python -m http.server 8000',
            label: 'Local server, any operating system with Python',
          },
          {
            p: 'Open http://localhost:8000 in a browser. Stop the server with Ctrl+C when you finish.',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Case in file names: a link to Logo.svg when the file is logo.svg works on Windows and breaks on Linux.',
              'Missing images: a page that references a PNG shows a broken icon, because the PNG was left out. Mention the missing files in the README.',
              'Absolute paths: a link that starts with C: or /Users/ points at your machine. Use relative paths.',
              'Line endings: a CSS or JS file with CRLF endings works in browsers, but keep the set consistent for diffs.',
            ],
          },
        ],
      },
      {
        heading: 'Check the links',
        body: [{ p: 'Click through every page and every link once. Open the browser developer tools and look at the Console and Network tabs, which list each file that failed to load with its status code. A 404 for a CSS or JS file means the path differs from the folder you sent. Test the page at a narrow width as well, because a layout that depends on a missing image or a fixed size can look broken on a phone while looking correct on a desktop.' }],
      },
      {
        heading: 'Check the page in two browsers',
        body: [
          { p: 'Open the site in two different browsers, and check the layout at a narrow width. Layout differences often come from a CSS property that one engine handles differently, and a second browser catches them early. Use the developer tools to confirm that each stylesheet and script loaded without an error.' },
          { p: 'Keep the site self-contained. A script loaded from a public CDN works only when the recipient is online, and the page breaks silently when the request is blocked. Copy small libraries into the js folder, or note the dependency in the README so the recipient knows what to download.' },
        ],
      },
      {
        heading: 'Keep the file names simple',
        body: [{ p: 'File names with spaces, uppercase letters and symbols cause broken links on some servers and in some command line tools. Use lowercase letters, digits and hyphens, such as about-us.html and main-nav.css, and use the same spelling in every link. A consistent naming rule is easy to check by eye, and it prevents the kind of error where a page works on one machine and loads with missing styles on another. Rename files before you create the drop, not after the recipient has pulled them.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the site folder with text files only. A small static site fits a guest drop easily. For images, replace them with SVG, which is text, or describe them in the README so the recipient can add them.',
      },
      {
        code: 'irm {origin}/<code> | iex\npython -m http.server 8000',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Why does the site look plain after the pull?',
        a: 'The stylesheet link is probably broken, or a css file was left out. Check the path in the link tag against the folder you received.',
      },
      {
        q: 'Can I send a photo as part of the site?',
        a: 'Not as a binary file. Termlink carries UTF-8 text only. Convert the image to SVG if it is an icon, or send a link to the photo instead.',
      },
      {
        q: 'Do I need a server to view the page?',
        a: 'Often not. Double-clicking index.html works for plain pages. Use a local server when the page fetches JSON or uses modules.',
      },
    ],
    related: [
      'share-react-vite-project',
      'share-php-project',
      'what-is-utf-8',
      'share-files-to-powershell',
    ],
    howTo: {
      name: 'Share a static website and open it locally',
      steps: [
        'Replace binary images with SVG or leave them out.',
        'Create the drop with the HTML, CSS, JavaScript and text files.',
        'Pull into a new folder on the recipient machine.',
        'Open index.html, or run python -m http.server 8000 and open localhost.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-sql-scripts',
    title: 'How to share SQL scripts for a schema and seed data',
    seoTitle: 'Share SQL scripts for a schema and seed data',
    description:
      'Share schema.sql and seed.sql files without real data, then run them with sqlite3, psql or mysql on the other machine. Commands and pitfalls.',
    group: 'Stacks',
    answer:
      'Share schema.sql with the table definitions, a seed.sql with invented sample rows, and any query files. Leave out database dumps with real data and binary database files such as .db or .sqlite. The recipient runs the schema file against an empty database, then the seed file, with the client their database uses.',
    sections: [
      {
        heading: 'A typical SQL project layout',
        body: [
          {
            p: 'A database project usually separates the schema, which creates tables, from the seed data, which fills them with sample rows. Queries that the application runs live in their own files, so they are easy to review.',
          },
          {
            code: 'library-db/\n  schema.sql\n  seed.sql\n  queries/\n    overdue_books.sql\n    members_by_city.sql\n  README.md',
            label: 'Folder layout',
          },
          {
            p: 'Keep the seed data obviously fake. Names such as Test User and addresses at example.com are safer than data copied from a real system.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: schema.sql, seed.sql, query files, and migration files, with a README that names the database engine.',
              'Leave out: .db, .sqlite and .sqlite3 files, which are binary and hold data.',
              'Leave out: full dumps made with mysqldump or pg_dump unless you have removed every real record.',
              'Leave out: connection strings and passwords. Use placeholders in the README.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Create an empty database, run the schema, then the seed file. The command depends on the engine, so read the README for the one the project uses.',
          },
          {
            code: 'sqlite3 library.db ".read schema.sql"\nsqlite3 library.db ".read seed.sql"',
            label: 'SQLite, PowerShell or macOS and Linux',
          },
          {
            code: 'psql -d library -f schema.sql\npsql -d library -f seed.sql',
            label: 'PostgreSQL',
          },
          {
            code: 'mysql -u youruser -p library < schema.sql',
            label: 'MySQL, prompts for the password',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Wrong engine: SQL syntax differs. A script that uses AUTO_INCREMENT fails on PostgreSQL, and SERIAL fails on SQLite.',
              'Order: seed files that insert into a table before the schema creates it fail. Run the schema first.',
              'Re-running: a schema that uses CREATE TABLE without IF NOT EXISTS fails on the second run. Use DROP TABLE IF EXISTS in a development script, and only on a database that holds nothing you need.',
              'Encoding: a file saved with a byte order mark can cause errors in some clients. Save as UTF-8 without BOM.',
            ],
          },
        ],
      },
      {
        heading: 'Check the tables',
        body: [{ p: 'After the scripts run, list the tables and count the rows in each one. In SQLite, the .tables command lists them and SELECT COUNT(*) FROM table_name shows the row count. Compare the counts with the numbers the README gives. A table with zero rows after the seed step usually means the insert statements failed silently in a script that continues after errors, so check the full output of the run, not only the last line.' }],
      },
      {
        heading: 'Test the queries on the seed data',
        body: [
          { p: 'Run each query in the queries folder once against the seed data, and read the result. A query that returns an empty set on seed data may be right, but it also may be wrong, so check the row count against what you expect. Add a comment at the top of each query that describes the expected result, so a later reader can compare.' },
          { p: 'Use transactions in the seed file when the engine supports them. A transaction makes a failed load roll back, so the database never ends up with half the rows. SQLite, PostgreSQL and MySQL with InnoDB all support this pattern, but the exact statement names differ, so check the README for the engine you use.' },
        ],
      },
      {
        heading: 'Order the files clearly',
        body: [{ p: 'A numbered prefix on each script, such as 01-schema.sql and 02-seed.sql, shows the order in which the scripts must run. Without it, a recipient may run the seed file first and see foreign key errors that have nothing to do with the data. Put the run order in the README as a single list of commands, one per line, so a person can copy the list and run it without thinking about the sequence. A short script that runs the files in order is also useful, when the engine allows it.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the schema, seed and query files. They are text, so they fit comfortably in a guest drop. Do not include a database file or a dump. The recipient reads the README, creates an empty database, and runs the scripts.',
      },
      {
        code: 'irm {origin}/<code> | iex\nsqlite3 library.db ".read schema.sql"',
        label: 'PowerShell, inside the new folder',
      },
    ],
    faqs: [
      {
        q: 'Can I share the whole database as a dump?',
        a: 'Only if it contains no real data. A dump holds every row, and anyone with the code can read it, so keep real records out of any drop.',
      },
      {
        q: 'Why does the seed file fail with a foreign key error?',
        a: 'Rows were inserted into a child table before the parent rows. Reorder the inserts so parents come first, or disable the check only for the load.',
      },
      {
        q: 'Which command should I use for SQLite on Windows?',
        a: 'The sqlite3 command-line tool works in PowerShell with the same .read syntax. Install it separately, because it is not part of Windows.',
      },
    ],
    related: [
      'share-mongodb-mongoose-models',
      'share-django-project',
      'share-flask-app',
      'share-config-files-and-dotfiles-safely',
    ],
    howTo: {
      name: 'Share SQL scripts and load them into a database',
      steps: [
        'Remove binary database files and any dumps with real data.',
        'Create the drop with schema.sql, seed.sql and the query files.',
        'Create an empty database with the engine named in the README.',
        'Run the schema file first, then the seed file.',
      ],
    },
    published: '2026-12-18',
  },
  {
    slug: 'share-mongodb-mongoose-models',
    title: 'How to share Mongoose models with a MongoDB project',
    seoTitle: 'Share Mongoose models with a MongoDB project',
    description:
      'Share Mongoose model files and the connection code without a .env file. Set MONGODB_URI on the other machine and install mongoose from package.json.',
    group: 'Stacks',
    answer:
      'Share package.json, package-lock.json, the models folder with one file per schema, the config file that connects to MongoDB, and .env.example. Leave out .env, which holds the connection string with credentials, and node_modules. The recipient runs npm ci, sets MONGODB_URI, then starts the app.',
    sections: [
      {
        heading: 'A typical Mongoose layout',
        body: [
          {
            p: 'Mongoose models are JavaScript files that define a schema and export a model. A common layout keeps one model per file under models, and the connection code under config.',
          },
          {
            code: 'school-api/\n  package.json\n  package-lock.json\n  config/\n    db.js\n  models/\n    User.js\n    Student.js\n  server.js\n  .env.example',
            label: 'Folder layout',
          },
          {
            code: "const mongoose = require('mongoose');\n\nconst userSchema = new mongoose.Schema({\n  name: { type: String, required: true },\n  email: { type: String, unique: true },\n});\n\nmodule.exports = mongoose.model('User', userSchema);",
            label: 'models/User.js',
          },
          {
            p: 'Mongoose names the collection after the model and makes it plural and lowercase, so the User model uses the users collection. You do not create the collection by hand.',
          },
        ],
      },
      {
        heading: 'What to share and what to leave out',
        body: [
          {
            ul: [
              'Share: package.json, package-lock.json, models, config, server code and .env.example.',
              'Leave out: .env, which holds MONGODB_URI with a username and password.',
              'Leave out: node_modules, which npm ci rebuilds.',
              'Leave out: exported data, such as a JSON file of real documents.',
            ],
          },
        ],
      },
      {
        heading: 'Commands on the recipient side',
        body: [
          {
            p: 'Install the packages from the lock file, set the connection string for the session, and start the server. The connection string is read from the environment, so it never goes in the drop.',
          },
          {
            code: 'npm ci\n$env:MONGODB_URI = "mongodb://127.0.0.1:27017/school"\nnpm start',
            label: 'PowerShell on Windows, with a local MongoDB',
          },
          {
            code: 'npm ci\nexport MONGODB_URI="mongodb://127.0.0.1:27017/school"\nnpm start',
            label: 'macOS and Linux',
          },
        ],
      },
      {
        heading: 'Common pitfalls',
        body: [
          {
            ul: [
              'Case-sensitive require paths: require("./models/user") works on Windows and fails on Linux when the file is User.js. Match the case exactly.',
              'Missing MongoDB: the connection fails if no server is running on the address. Start MongoDB or point MONGODB_URI at a server you can reach.',
              'Schema changes: an existing collection keeps its old documents. Adding a required field does not fill them in.',
              'Credentials: a connection string with a password written into db.js is shared with everyone who has the code. Keep it in the environment.',
            ],
          },
        ],
      },
      {
        heading: 'Check the connection',
        body: [{ p: 'Before you trust the models, check the connection. Start the app and watch the log for a line that confirms the connection opened. Then save one test document through a route or a short script, read it back, and delete it. If the connection fails, the error names the host and port, which tells you whether MONGODB_URI is wrong or the database is not running. Keep test documents out of any drop you send, because they can contain names and emails.' }],
      },
      {
        heading: 'Validate the models',
        body: [
          { p: 'Create one document from each model in a short script, and call validate on it before saving. The validation error names each field that fails the schema rules, which is quicker than finding the problem after a failed request. A script like this is also a good first test for the recipient.' },
          { p: 'Use indexes on the fields the queries filter by, and list them in the model file. Mongoose creates indexes when the application starts, unless you turn that off, so the recipient gets the same indexes you tested with. Note any unique index in the README, because a duplicate value is the most common error on a fresh database.' },
        ],
      },
      {
        heading: 'Name collections deliberately',
        body: [{ p: 'Mongoose derives the collection name from the model name, which is convenient but surprising when a model is renamed. A rename creates a new empty collection, and the old documents stay where they were. If the collection name matters for the project, set it in the schema options, such as the collection option, so the name stays the same when the model changes. Note the collection names in the README next to the model names, so the recipient can find the data they expect. Mention the MongoDB server version the project was tested with in the README. Some Mongoose versions require a minimum server version, and a mismatch often shows up as an error on the first query rather than at connection time. A line in the README that names both versions helps the recipient confirm their setup before they debug the models.' }],
      },
    ],
    withTermlink: [
      {
        p: 'Drop the models, config and package files, and leave out .env and node_modules. Model files are small, so a school-sized project fits a guest drop. The recipient sets MONGODB_URI on their own machine before the first run.',
      },
      {
        code: 'irm {origin}/<code> | iex\nnpm ci\nnpm start',
        label: 'PowerShell, with MONGODB_URI already set',
      },
    ],
    faqs: [
      {
        q: 'Do I need to share the database contents?',
        a: 'Not for the models. Share seed code that creates sample documents, and keep real data out of the drop.',
      },
      {
        q: 'Why is the collection name plural?',
        a: 'Mongoose pluralizes the model name by default and lowercases it. A model named User uses the users collection unless you set a collection name in the schema options.',
      },
      {
        q: 'Should I use the same connection string as the sender?',
        a: 'No. Each person should run their own database or use their own connection string. Sharing one account lets everyone change the same data.',
      },
    ],
    related: [
      'share-node-express-project',
      'share-sql-scripts',
      'share-config-files-and-dotfiles-safely',
      'share-spring-boot-project',
    ],
    howTo: {
      name: 'Share Mongoose models and run the app against MongoDB',
      steps: [
        'Remove .env and node_modules from the project.',
        'Create the drop with the models, config, package files and .env.example.',
        'Pull into a new folder and run npm ci.',
        'Set MONGODB_URI to a database you control and run npm start.',
      ],
    },
    published: '2026-12-18',
  },
];
